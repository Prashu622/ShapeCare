import mongoose from 'mongoose';
import { BILL_ITEM_TYPES, BILL_STATUSES, PAYMENT_METHODS } from '../config/constants.js';
import { currentYear } from '../utils/dates.js';
import { round2 } from '../utils/validators.js';
import { baseOptions } from './baseOptions.js';
import { nextSequence } from './Counter.js';

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: BILL_ITEM_TYPES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    amount: { type: Number, required: true, min: 0.01 },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    method: { type: String, enum: PAYMENT_METHODS, default: 'Cash' },
    paidAt: { type: Date, default: Date.now },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    billNo: { type: String, required: true, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    // null for outpatient bills; set for an admission so discharge can verify it.
    admission: { type: mongoose.Schema.Types.ObjectId, ref: 'Admission', default: null },
    items: {
      type: [itemSchema],
      validate: { validator: (v) => v.length > 0, message: 'A bill needs at least one charge' },
    },
    // The three money fields are always computed by the server, never accepted from the client.
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, required: true, min: 0, default: 0 },
    pendingAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: BILL_STATUSES, required: true },
    payments: { type: [paymentSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

billSchema.index({ patient: 1, createdAt: -1 });
billSchema.index({ admission: 1 });
billSchema.index({ status: 1, createdAt: -1 });

export const statusFor = (total, paid) => (paid >= total ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid');

/** BILL-<year>-<4+ digit running number>, e.g. BILL-2026-0001. */
export async function generateBillNo() {
  const year = currentYear();
  const n = await nextSequence(`bill-${year}`);
  return `BILL-${year}-${String(n).padStart(4, '0')}`;
}

const Bill = mongoose.model('Bill', billSchema);

/** Totals across every bill linked to one admission — used by the discharge check. */
export async function billingSummary(admissionId) {
  const bills = await Bill.find({ admission: admissionId }).select('totalAmount paidAmount pendingAmount');
  return {
    count: bills.length,
    total: round2(bills.reduce((s, b) => s + b.totalAmount, 0)),
    paid: round2(bills.reduce((s, b) => s + b.paidAmount, 0)),
    pending: round2(bills.reduce((s, b) => s + b.pendingAmount, 0)),
  };
}

export default Bill;
