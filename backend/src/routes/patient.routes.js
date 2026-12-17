import { Router } from 'express';
import { createPatient, getPatient, listPatients, updatePatient } from '../controllers/patient.controller.js';
import { protect } from '../middleware/auth.js';
import { validateIdParam } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.route('/').get(listPatients).post(createPatient);
router.route('/:id').all(validateIdParam).get(getPatient).put(updatePatient);

export default router;
