import { Router } from 'express';
import { addPayment, createBill, listBills } from '../controllers/bill.controller.js';
import { protect } from '../middleware/auth.js';
import { validateIdParam } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.route('/').get(listBills).post(createBill);
router.post('/:id/payments', validateIdParam, addPayment);

export default router;
