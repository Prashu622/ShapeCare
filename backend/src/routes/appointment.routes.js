import { Router } from 'express';
import {
  createAppointment,
  listAppointments,
  updateAppointmentStatus,
} from '../controllers/appointment.controller.js';
import { protect } from '../middleware/auth.js';
import { validateIdParam } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.route('/').get(listAppointments).post(createAppointment);
router.patch('/:id/status', validateIdParam, updateAppointmentStatus);

export default router;
