// Single source of truth for the allowed values. Keep in sync with frontend/src/constants.js.

export const DEPARTMENTS = [
  'General Medicine',
  'Cardiology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
  'Neurology',
  'Dermatology',
  'ENT',
  'Ophthalmology',
  'Emergency',
];

export const GENDERS = ['Male', 'Female', 'Other'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const APPOINTMENT_STATUSES = ['Scheduled', 'Completed', 'Cancelled', 'No-show'];

export const BED_TYPES = ['General', 'Semi-Private', 'Private', 'ICU'];
export const BED_STATUSES = ['Available', 'Occupied'];

export const ADMISSION_STATUSES = ['Admitted', 'Discharged'];

export const BILL_ITEM_TYPES = ['Consultation', 'Room/Bed', 'Other'];
export const BILL_STATUSES = ['Unpaid', 'Partial', 'Paid'];
export const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Net Banking'];

// The hospital runs on Indian Standard Time (no daylight saving). All "today" / "now" decisions
// use this zone, not the server's zone — Render's servers run in UTC.
export const HOSPITAL_TZ = 'Asia/Kolkata';
export const HOSPITAL_UTC_OFFSET = '+05:30';
