import { Router } from 'express';
import {
  checkCompliance,
  getComplianceHistory,
  getComplianceCheckById,
} from '../controllers/compliance.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// All compliance routes require authentication
router.use(authenticateToken);

// POST /api/compliance/check - Perform compliance check
router.post('/check', checkCompliance);

// GET /api/compliance/history - Get user's compliance check history
router.get('/history', getComplianceHistory);

// GET /api/compliance/:id - Get specific compliance check
router.get('/:id', getComplianceCheckById);

export default router;
