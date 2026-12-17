import mongoose from 'mongoose';
import { ADMISSION_STATUSES } from '../config/constants.js';
import { stayDays } from '../utils/dates.js';
import { round2 } from '../utils/validators.js';
import { baseOptions } from './baseOptions.js';

const admissionSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    bed: { type: mongoose.Schema.Types.ObjectId, ref: 'Bed', required: true },
    reason: { type: String, required: [true, 'Reason is required'], trim: true, maxlength: 300 },
    // Bed rate frozen at admission time, so a later price change can't alter an existing stay's bill.
    chargePerDay: { type: Number, required: true, min: 0 },
    admittedAt: { type: Date, default: Date.now },
    dischargedAt: { type: Date, default: null },
    dischargeSummary: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: ADMISSION_STATUSES, default: 'Admitted' },
    admittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    dischargedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

// Two database-level guarantees (only for *current* admissions):
//   - a patient can't be admitted twice at once
//   - a bed can't hold two patients at once
admissionSchema.index({ patient: 1 }, { unique: true, partialFilterExpression: { status: 'Admitted' } });
admissionSchema.index({ bed: 1 }, { unique: true, partialFilterExpression: { status: 'Admitted' } });
admissionSchema.index({ status: 1, admittedAt: -1 });

// Computed on the fly (not stored): days of stay and the room charge so far.
admissionSchema.virtual('daysStayed').get(function daysStayed() {
  return stayDays(this.admittedAt, this.dischargedAt || new Date());
});
admissionSchema.virtual('estimatedRoomCharge').get(function estimatedRoomCharge() {
  return round2(this.daysStayed * (this.chargePerDay || 0));
});

export default mongoose.model('Admission', admissionSchema);
