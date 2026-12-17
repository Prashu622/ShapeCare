import { BILL_ITEM_TYPES, BILL_STATUSES, PAYMENT_METHODS } from '../config/constants.js';
import Admission from '../models/Admission.js';
import Bill, { generateBillNo, statusFor } from '../models/Bill.js';
import Patient from '../models/Patient.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { qstr, requireId, requireNumber, requireOneOf, requireString, round2 } from '../utils/validators.js';

const populate = (query) => query.populate('patient', 'uhid name');

function parseItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'Add at least one charge');
  if (items.length > 50) throw new HttpError(400, 'A bill can have at most 50 charges');
  return items.map((it, i) => ({
    type: requireOneOf(it?.type, BILL_ITEM_TYPES, `charge type (row ${i + 1})`),
    description: requireString(it?.description, `Description (row ${i + 1})`, { max: 200 }),
    amount: round2(requireNumber(it?.amount, `Amount (row ${i + 1})`, { min: 0.01, max: 10000000 })),
  }));
}

/** GET /api/bills?status=&admission=&patient= */
export const listBills = asyncHandler(async (req, res) => {
  const filter = {};
  const status = qstr(req.query.status);
  const admission = qstr(req.query.admission);
  const patient = qstr(req.query.patient);
  if (status) filter.status = requireOneOf(status, BILL_STATUSES, 'status');
  if (admission) filter.admission = requireId(admission, 'admission');
  if (patient) filter.patient = requireId(patient, 'patient');

  res.json(await populate(Bill.find(filter).sort({ createdAt: -1 }).limit(500)));
});

/** POST /api/bills — total, pending and status are computed here, never trusted from the client. */
export const createBill = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const patientId = requireId(b.patient, 'patient');
  const items = parseItems(b.items);
  const total = round2(items.reduce((sum, i) => sum + i.amount, 0));

  const paid =
    b.paidAmount === undefined || b.paidAmount === '' || b.paidAmount === null
      ? 0
      : round2(requireNumber(b.paidAmount, 'Paid amount', { min: 0, max: total }));
  const method = requireOneOf(b.paymentMethod ?? 'Cash', PAYMENT_METHODS, 'payment method');

  const patient = await Patient.findById(patientId);
  if (!patient) throw new HttpError(404, 'Patient not found');

  let admissionId = null;
  if (b.admission) {
    admissionId = requireId(b.admission, 'admission');
    const admission = await Admission.findById(admissionId);
    if (!admission) throw new HttpError(404, 'Admission not found');
    if (String(admission.patient) !== String(patient._id))
      throw new HttpError(400, 'That admission belongs to a different patient');
  }

  const bill = await Bill.create({
    billNo: await generateBillNo(),
    patient: patient._id,
    admission: admissionId,
    items,
    totalAmount: total,
    paidAmount: paid,
    pendingAmount: round2(total - paid),
    status: statusFor(total, paid),
    payments: paid > 0 ? [{ amount: paid, method, receivedBy: req.user._id }] : [],
    createdBy: req.user._id,
  });

  res.status(201).json(await populate(Bill.findById(bill._id)));
});

/** POST /api/bills/:id/payments — { amount, method } */
export const addPayment = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const amount = round2(requireNumber(b.amount, 'Amount', { min: 0.01, max: 10000000 }));
  const method = requireOneOf(b.method ?? 'Cash', PAYMENT_METHODS, 'payment method');

  const bill = await Bill.findById(req.params.id);
  if (!bill) throw new HttpError(404, 'Bill not found');
  if (amount > bill.pendingAmount)
    throw new HttpError(400, `Amount cannot exceed the pending balance (₹${bill.pendingAmount})`);

  const paidAmount = round2(bill.paidAmount + amount);
  const pendingAmount = round2(bill.totalAmount - paidAmount);

  // Compare-and-swap: the update only applies if nobody else changed paidAmount in the meantime,
  // so two simultaneous payments can never overpay the bill.
  const updated = await populate(
    Bill.findOneAndUpdate(
      { _id: bill._id, paidAmount: bill.paidAmount },
      {
        $set: { paidAmount, pendingAmount, status: statusFor(bill.totalAmount, paidAmount) },
        $push: { payments: { amount, method, paidAt: new Date(), receivedBy: req.user._id } },
      },
      { new: true }
    )
  );
  if (!updated) throw new HttpError(409, 'This bill was just updated by someone else. Refresh and try again.');
  res.json(updated);
});
