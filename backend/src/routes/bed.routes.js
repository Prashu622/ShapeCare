import { Router } from 'express';
import { createBed, listBeds } from '../controllers/bed.controller.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', listBeds);
router.post('/', requireRole('admin'), createBed);

export default router;
