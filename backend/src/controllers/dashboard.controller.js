import Admission from '../models/Admission.js';
import Appointment from '../models/Appointment.js';
import Bed from '../models/Bed.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { todayStr } from '../utils/dates.js';

/** GET /api/dashboard/stats */
export const getStats = asyncHandler(async (_req, res) => {
  const [patients, appointments, todayAppointments, doctors, admitted, availableBeds, occupiedBeds] =
    await Promise.all([
      Patient.countDocuments(),
      Appointment.countDocuments(),
      Appointment.countDocuments({ date: todayStr(), status: { $ne: 'Cancelled' } }),
      Doctor.countDocuments({ isActive: true }),
      Admission.countDocuments({ status: 'Admitted' }),
      Bed.countDocuments({ status: 'Available' }),
      Bed.countDocuments({ status: 'Occupied' }),
    ]);

  res.json({ patients, appointments, todayAppointments, doctors, admitted, availableBeds, occupiedBeds });
});
