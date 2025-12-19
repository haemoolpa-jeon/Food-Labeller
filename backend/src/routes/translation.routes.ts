import { Router } from 'express';
import { translateProduct, getRequiredLanguages } from '../controllers/translation.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// POST /api/translate - Translate product for target country
router.post('/', authenticateToken, translateProduct);

// GET /api/translate/languages/:countryCode - Get required languages for a country
router.get('/languages/:countryCode', authenticateToken, getRequiredLanguages);

export default router;
