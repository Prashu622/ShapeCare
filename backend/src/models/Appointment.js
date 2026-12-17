import mongoose from 'mongoose';
import { APPOINTMENT_STATUSES } from '../config/constants.js';
import { baseOptions } from './baseOptions.js';

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    department: { type: String, required: true },
    // Stored as plain strings ("2026-12-20", "14:30") in hospital time, so they never shift with time zones.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    reason: { type: String, trim: true, maxlength: 300, default: '' },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'Scheduled' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

// Database-level guard against double booking: a doctor can have only ONE *scheduled*
// appointment per date+time. Cancelled / completed ones don't block the slot.
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: 'Scheduled' } }
);
appointmentSchema.index({ date: 1, time: 1 });
appointmentSchema.index({ patient: 1 });

export default mongoose.model('Appointment', appointmentSchema);
