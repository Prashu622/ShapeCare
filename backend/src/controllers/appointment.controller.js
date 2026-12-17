import { APPOINTMENT_STATUSES } from '../config/constants.js';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { isValidDateString, isValidTimeString, nowTimeStr, todayStr } from '../utils/dates.js';
import { optionalString, qstr, requireId, requireOneOf } from '../utils/validators.js';

const SLOT_TAKEN = 'This doctor already has a scheduled appointment at that date and time. Choose another slot.';

const populate = (query) =>
  query.populate('patient', 'uhid name age gender phone').populate('doctor', 'name department');

/** GET /api/appointments?status=&date=&patient=&doctor= */
export const listAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  const status = qstr(req.query.status);
  const date = qstr(req.query.date);
  const patient = qstr(req.query.patient);
  const doctor = qstr(req.query.doctor);

  if (status) filter.status = requireOneOf(status, APPOINTMENT_STATUSES, 'status');
  if (date) {
    if (!isValidDateString(date)) throw new HttpError(400, 'Date must be in YYYY-MM-DD format');
    filter.date = date;
  }
  if (patient) filter.patient = requireId(patient, 'patient');
  if (doctor) filter.doctor = requireId(doctor, 'doctor');

  // Upcoming (Scheduled) ones: soonest first. Everything else: most recent first.
  const order = status === 'Scheduled' ? 1 : -1;
  res.json(await populate(Appointment.find(filter).sort({ date: order, time: order }).limit(500)));
});

/** POST /api/appointments */
export const createAppointment = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const patientId = requireId(b.patient, 'patient');
  const doctorId = requireId(b.doctor, 'doctor');
  if (!isValidDateString(b.date)) throw new HttpError(400, 'Pick a valid date');
  if (!isValidTimeString(b.time)) throw new HttpError(400, 'Pick a valid time');
  const reason = optionalString(b.reason, 'Reason', 300);

  // "Today" and "now" are in hospital time (IST), not the server's time zone.
  if (b.date < todayStr()) throw new HttpError(400, 'Appointment date cannot be in the past');
  if (b.date === todayStr() && b.time < nowTimeStr())
    throw new HttpError(400, 'Choose a time later than the current time');

  const [patient, doctor] = await Promise.all([Patient.findById(patientId), Doctor.findById(doctorId)]);
  if (!patient) throw new HttpError(404, 'Patient not found');
  if (!doctor) throw new HttpError(404, 'Doctor not found');
  if (!doctor.isActive) throw new HttpError(400, 'This doctor is not accepting appointments right now');
  if (typeof b.department === 'string' && b.department && b.department !== doctor.department)
    throw new HttpError(400, 'The selected doctor does not belong to that department');

  // Friendly pre-checks; the unique partial index is the real guarantee under concurrent requests.
  if (await Appointment.exists({ doctor: doctor._id, date: b.date, time: b.time, status: 'Scheduled' }))
    throw new HttpError(409, SLOT_TAKEN);
  if (await Appointment.exists({ patient: patient._id, date: b.date, time: b.time, status: 'Scheduled' }))
    throw new HttpError(409, 'This patient already has an appointment at that date and time');

  let appointment;
  try {
    appointment = await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      department: doctor.department, // taken from the doctor record, not trusted from the client
      date: b.date,
      time: b.time,
      reason,
      createdBy: req.user._id,
    });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, SLOT_TAKEN);
    throw err;
  }

  res.status(201).json(await populate(Appointment.findById(appointment._id)));
});

/** PATCH /api/appointments/:id/status */
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const status = requireOneOf(req.body?.status, APPOINTMENT_STATUSES, 'status');

  let appointment;
  try {
    appointment = await populate(
      Appointment.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true })
    );
  } catch (err) {
    // Moving a cancelled appointment back to "Scheduled" can collide with another booking in that slot.
    if (err.code === 11000)
      throw new HttpError(409, 'Cannot reschedule: the doctor has another scheduled appointment at that time');
    throw err;
  }
  if (!appointment) throw new HttpError(404, 'Appointment not found');
  res.json(appointment);
});
