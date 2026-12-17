import { BLOOD_GROUPS, GENDERS } from '../config/constants.js';
import Patient, { generateUhid } from '../models/Patient.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import {
  escapeRegex,
  optionalEmail,
  optionalString,
  qstr,
  requireNumber,
  requireOneOf,
  requirePhone,
  requireString,
} from '../utils/validators.js';

/** Validates the request body and returns ONLY the fields a client may set (never uhid / createdBy). */
function parsePatient(body = {}) {
  return {
    name: requireString(body.name, 'Name', { min: 2, max: 80 }),
    age: requireNumber(body.age, 'Age', { min: 0, max: 120, integer: true }),
    gender: requireOneOf(body.gender, GENDERS, 'gender'),
    phone: requirePhone(body.phone),
    email: optionalEmail(body.email),
    bloodGroup: body.bloodGroup ? requireOneOf(body.bloodGroup, BLOOD_GROUPS, 'blood group') : '',
    address: optionalString(body.address, 'Address', 300),
  };
}

/** GET /api/patients?search= — name, phone or UHID; newest first. */
export const listPatients = asyncHandler(async (req, res) => {
  const search = qstr(req.query.search).slice(0, 50);
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { phone: rx }, { uhid: rx }];
  }
  res.json(await Patient.find(filter).sort({ createdAt: -1 }).limit(200));
});

/** POST /api/patients — registers a patient and generates the UHID. */
export const createPatient = asyncHandler(async (req, res) => {
  const data = parsePatient(req.body);
  const uhid = await generateUhid();
  const patient = await Patient.create({ ...data, uhid, createdBy: req.user._id });
  res.status(201).json(patient);
});

/** GET /api/patients/:id */
export const getPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw new HttpError(404, 'Patient not found');
  res.json(patient);
});

/** PUT /api/patients/:id — the UHID can never be changed. */
export const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndUpdate(req.params.id, parsePatient(req.body), {
    new: true,
    runValidators: true,
  });
  if (!patient) throw new HttpError(404, 'Patient not found');
  res.json(patient);
});
