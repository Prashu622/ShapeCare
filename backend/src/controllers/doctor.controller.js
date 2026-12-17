import { DEPARTMENTS } from '../config/constants.js';
import Doctor from '../models/Doctor.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import {
  optionalEmail,
  optionalString,
  qstr,
  requireNumber,
  requireOneOf,
  requirePhone,
  requireString,
} from '../utils/validators.js';

function parseDoctor(body = {}) {
  if (body.isActive !== undefined && typeof body.isActive !== 'boolean')
    throw new HttpError(400, 'Status must be active or inactive');
  return {
    name: requireString(body.name, 'Name', { min: 2, max: 80 }),
    department: requireOneOf(body.department, DEPARTMENTS, 'department'),
    speciality: optionalString(body.speciality, 'Speciality', 80),
    phone: requirePhone(body.phone),
    email: optionalEmail(body.email),
    consultationFee:
      body.consultationFee === undefined || body.consultationFee === ''
        ? 0
        : requireNumber(body.consultationFee, 'Consultation fee', { min: 0, max: 100000 }),
    isActive: body.isActive ?? true,
  };
}

/** GET /api/doctors?department=&active=true */
export const listDoctors = asyncHandler(async (req, res) => {
  const filter = {};
  const department = qstr(req.query.department);
  if (department) filter.department = requireOneOf(department, DEPARTMENTS, 'department');
  const active = qstr(req.query.active);
  if (active === 'true') filter.isActive = true;
  else if (active === 'false') filter.isActive = false;

  res.json(await Doctor.find(filter).sort({ department: 1, name: 1 }));
});

/** POST /api/doctors — admin only (enforced in the route). */
export const createDoctor = asyncHandler(async (req, res) => {
  res.status(201).json(await Doctor.create(parseDoctor(req.body)));
});

/** PUT /api/doctors/:id — admin only. Unknown fields in the body (e.g. _id, createdAt) are ignored. */
export const updateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, parseDoctor(req.body), {
    new: true,
    runValidators: true,
  });
  if (!doctor) throw new HttpError(404, 'Doctor not found');
  res.json(doctor);
});
