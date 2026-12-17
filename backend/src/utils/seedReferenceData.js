import { env } from '../config/env.js';
import Bed from '../models/Bed.js';
import Doctor from '../models/Doctor.js';

// Starter "reference data" so a fresh database is immediately usable. No patient data is ever seeded.
const DOCTORS = [
  ['Dr. Anita Sharma', 'Cardiology', 'Interventional Cardiology', '9811100001', 800],
  ['Dr. Rajesh Kumar', 'General Medicine', 'Internal Medicine', '9811100002', 500],
  ['Dr. Meera Iyer', 'Pediatrics', 'Child Health', '9811100003', 600],
  ['Dr. Vikram Singh', 'Orthopedics', 'Joint Replacement', '9811100004', 700],
  ['Dr. Sunita Rao', 'Gynecology', 'Obstetrics', '9811100005', 700],
  ['Dr. Arjun Mehta', 'Neurology', 'Neurologist', '9811100006', 900],
  ['Dr. Priya Nair', 'Dermatology', 'Skin and Hair', '9811100007', 600],
  ['Dr. Imran Khan', 'ENT', 'ENT Surgeon', '9811100008', 600],
  ['Dr. Kavita Desai', 'Ophthalmology', 'Eye Surgeon', '9811100009', 600],
  ['Dr. Rohit Verma', 'Emergency', 'Emergency Medicine', '9811100010', 500],
].map(([name, department, speciality, phone, consultationFee]) => ({
  name,
  department,
  speciality,
  phone,
  consultationFee,
  email: `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@shapecare.example`,
}));

const wardBeds = (prefix, count, ward, type, chargePerDay, start) =>
  Array.from({ length: count }, (_, i) => ({ bedNumber: `${prefix}${start + i}`, ward, type, chargePerDay }));

const BEDS = [
  ...wardBeds('G-', 6, 'General Ward', 'General', 1500, 101),
  ...wardBeds('S-', 4, 'Semi-Private Ward', 'Semi-Private', 2500, 201),
  ...wardBeds('P-', 4, 'Private Ward', 'Private', 4000, 301),
  ...wardBeds('ICU-', 3, 'ICU', 'ICU', 8000, 1),
];

/** Inserts starter doctors / beds only into collections that are completely empty. Safe on every start. */
export async function seedReferenceData() {
  if (!env.seedReferenceData) return;
  try {
    if ((await Doctor.estimatedDocumentCount()) === 0) {
      await Doctor.insertMany(DOCTORS);
      console.log(`✅ Seeded ${DOCTORS.length} starter doctors`);
    }
    if ((await Bed.estimatedDocumentCount()) === 0) {
      await Bed.insertMany(BEDS);
      console.log(`✅ Seeded ${BEDS.length} starter beds`);
    }
  } catch (err) {
    console.warn('⚠️  Could not seed starter data:', err.message);
  }
}
