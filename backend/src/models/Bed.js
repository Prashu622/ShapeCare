import mongoose from 'mongoose';
import { BED_STATUSES, BED_TYPES } from '../config/constants.js';
import { baseOptions } from './baseOptions.js';

const bedSchema = new mongoose.Schema(
  {
    bedNumber: {
      type: String,
      required: [true, 'Bed number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{1,12}$/, 'Bed number can contain only letters, numbers and hyphens'],
    },
    ward: { type: String, required: [true, 'Ward is required'], trim: true, maxlength: 60 },
    type: { type: String, enum: BED_TYPES, default: 'General' },
    chargePerDay: { type: Number, required: [true, 'Charge per day is required'], min: 0 },
    status: { type: String, enum: BED_STATUSES, default: 'Available' },
    currentPatient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', default: null },
    currentAdmission: { type: mongoose.Schema.Types.ObjectId, ref: 'Admission', default: null },
  },
  baseOptions
);

bedSchema.index({ ward: 1, bedNumber: 1 });
bedSchema.index({ status: 1 });

export default mongoose.model('Bed', bedSchema);
