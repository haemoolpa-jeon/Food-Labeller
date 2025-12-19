import { Router } from 'express';
import { generateLabel } from '../controllers/label.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// All label routes require authentication
router.use(authenticateToken);

/**
 * POST /api/labels/generate
 * Generate a PDF label from a compliance check
 * Body: { complianceCheckId: string }
 */
router.post('/generate', generateLabel);

export default router;
