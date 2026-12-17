import { ADMISSION_STATUSES } from '../config/constants.js';
import Admission from '../models/Admission.js';
import Bed from '../models/Bed.js';
import { billingSummary } from '../models/Bill.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { dateStringToInstant, isValidDateString, todayStr } from '../utils/dates.js';
import { qstr, requireId, requireOneOf, requireString } from '../utils/validators.js';

const populate = (query) =>
  query
    .populate('patient', 'uhid name age gender phone')
    .populate('doctor', 'name department')
    .populate('bed', 'bedNumber ward type chargePerDay');

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

/** GET /api/admissions?status=Admitted|Discharged&patient= */
export const listAdmissions = asyncHandler(async (req, res) => {
  const filter = {};
  const status = qstr(req.query.status);
  const patient = qstr(req.query.patient);
  if (status) filter.status = requireOneOf(status, ADMISSION_STATUSES, 'status');
  if (patient) filter.patient = requireId(patient, 'patient');

  const sort = status === 'Discharged' ? { dischargedAt: -1 } : { admittedAt: -1 };
  res.json(await populate(Admission.find(filter).sort(sort).limit(500)));
});

/** POST /api/admissions — admit a patient and allocate a bed. */
export const admitPatient = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const patientId = requireId(b.patient, 'patient');
  const doctorId = requireId(b.doctor, 'doctor');
  const bedId = requireId(b.bed, 'bed');
  const reason = requireString(b.reason, 'Reason / diagnosis', { min: 3, max: 300 });

  const [patient, doctor] = await Promise.all([Patient.findById(patientId), Doctor.findById(doctorId)]);
  if (!patient) throw new HttpError(404, 'Patient not found');
  if (!doctor) throw new HttpError(404, 'Doctor not found');
  if (!doctor.isActive) throw new HttpError(400, 'This doctor is not active');

  if (await Admission.exists({ patient: patient._id, status: 'Admitted' }))
    throw new HttpError(409, `${patient.name} is already admitted. Discharge the current admission first.`);

  // Step 1 — claim the bed. This is ONE atomic database operation: the filter only matches while the
  // bed is still "Available", so if two staff members click the same bed at the same instant,
  // exactly one of them gets it and the other gets null here.
  const bed = await Bed.findOneAndUpdate(
    { _id: bedId, status: 'Available' },
    { status: 'Occupied', currentPatient: patient._id },
    { new: true }
  );
  if (!bed) {
    const exists = await Bed.exists({ _id: bedId });
    throw exists
      ? new HttpError(409, 'That bed is no longer available. Please choose another bed.')
      : new HttpError(404, 'Bed not found');
  }

  // Step 2 — record the admission. If this fails for any reason, give the bed back.
  let admission;
  try {
    admission = await Admission.create({
      patient: patient._id,
      doctor: doctor._id,
      bed: bed._id,
      reason,
      chargePerDay: bed.chargePerDay,
      admittedBy: req.user._id,
    });
  } catch (err) {
    await Bed.updateOne({ _id: bed._id }, { status: 'Available', currentPatient: null, currentAdmission: null });
    if (err.code === 11000) throw new HttpError(409, `${patient.name} is already admitted.`);
    throw err;
  }

  await Bed.updateOne({ _id: bed._id }, { currentAdmission: admission._id });
  res.status(201).json(await populate(Admission.findById(admission._id)));
});

/** POST /api/admissions/:id/discharge — { dischargeDate: 'YYYY-MM-DD', summary, allowPending? } */
export const dischargePatient = asyncHandler(async (req, res) => {
  const b = req.body || {};
  if (!isValidDateString(b.dischargeDate)) throw new HttpError(400, 'Pick a valid discharge date');
  const summary = requireString(b.summary, 'Discharge summary', { min: 3, max: 2000 });
  const allowPending = b.allowPending === true; // strictly boolean true — "true" the string does not count

  const admission = await Admission.findById(req.params.id);
  if (!admission) throw new HttpError(404, 'Admission not found');
  if (admission.status !== 'Admitted') throw new HttpError(409, 'This patient has already been discharged');

  if (b.dischargeDate < todayStr(admission.admittedAt))
    throw new HttpError(400, 'Discharge date cannot be before the admission date');
  if (b.dischargeDate > todayStr()) throw new HttpError(400, 'Discharge date cannot be in the future');

  // Bill check: every discharge needs a bill with nothing pending, unless staff explicitly override.
  if (!allowPending) {
    const bills = await billingSummary(admission._id);
    if (bills.count === 0)
      throw new HttpError(400, 'No bill has been created for this admission. Create a bill before discharging.');
    if (bills.pending > 0)
      throw new HttpError(400, `${inr(bills.pending)} is still pending. Collect the payment or confirm discharge with pending dues.`);
  }

  let dischargedAt = b.dischargeDate === todayStr() ? new Date() : dateStringToInstant(b.dischargeDate);
  if (dischargedAt < admission.admittedAt) dischargedAt = admission.admittedAt;

  // Only succeeds while the admission is still "Admitted" — a double-click can't discharge twice.
  const updated = await Admission.findOneAndUpdate(
    { _id: admission._id, status: 'Admitted' },
    { status: 'Discharged', dischargedAt, dischargeSummary: summary, dischargedBy: req.user._id },
    { new: true }
  );
  if (!updated) throw new HttpError(409, 'This patient has already been discharged');

  // Release the bed.
  await Bed.updateOne(
    { _id: admission.bed },
    { status: 'Available', currentPatient: null, currentAdmission: null }
  );

  res.json(await populate(Admission.findById(updated._id)));
});
