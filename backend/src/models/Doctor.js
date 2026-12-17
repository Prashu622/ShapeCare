import mongoose from 'mongoose';
import { DEPARTMENTS } from '../config/constants.js';
import { baseOptions } from './baseOptions.js';

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 80 },
    department: { type: String, required: [true, 'Department is required'], enum: DEPARTMENTS },
    speciality: { type: String, trim: true, maxlength: 80, default: '' },
    phone: { type: String, required: [true, 'Phone is required'], trim: true, match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'] },
    email: { type: String, trim: true, lowercase: true, default: '' },
    consultationFee: { type: Number, min: 0, default: 0 },
    // Doctors are deactivated, never deleted, so old appointments/admissions keep their reference.
    isActive: { type: Boolean, default: true },
  },
  baseOptions
);

doctorSchema.index({ department: 1, name: 1 });

export default mongoose.model('Doctor', doctorSchema);
