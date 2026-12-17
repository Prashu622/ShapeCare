import { Router } from 'express';
import { admitPatient, dischargePatient, listAdmissions } from '../controllers/admission.controller.js';
import { protect } from '../middleware/auth.js';
import { validateIdParam } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.route('/').get(listAdmissions).post(admitPatient);
router.post('/:id/discharge', validateIdParam, dischargePatient);

export default router;
