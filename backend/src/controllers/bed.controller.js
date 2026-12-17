import { BED_TYPES } from '../config/constants.js';
import Bed from '../models/Bed.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { requireNumber, requireOneOf, requireString } from '../utils/validators.js';

/** GET /api/beds — every bed with its live status and current patient. */
export const listBeds = asyncHandler(async (_req, res) => {
  res.json(await Bed.find().sort({ ward: 1, bedNumber: 1 }).populate('currentPatient', 'uhid name'));
});

/** POST /api/beds — admin only. */
export const createBed = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const bedNumber = requireString(b.bedNumber, 'Bed number', { max: 12 }).toUpperCase();
  if (!/^[A-Z0-9-]{1,12}$/.test(bedNumber))
    throw new HttpError(400, 'Bed number can contain only letters, numbers and hyphens');

  try {
    const bed = await Bed.create({
      bedNumber,
      ward: requireString(b.ward, 'Ward', { max: 60 }),
      type: requireOneOf(b.type ?? 'General', BED_TYPES, 'bed type'),
      chargePerDay: requireNumber(b.chargePerDay, 'Charge per day', { min: 0, max: 1000000 }),
    });
    res.status(201).json(bed);
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, `Bed ${bedNumber} already exists`);
    throw err;
  }
});
