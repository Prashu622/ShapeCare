import { Router } from 'express';
import { createDoctor, listDoctors, updateDoctor } from '../controllers/doctor.controller.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validateIdParam } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/', listDoctors); // any signed-in user can view doctors
router.post('/', requireRole('admin'), createDoctor);
router.put('/:id', validateIdParam, requireRole('admin'), updateDoctor);

export default router;
