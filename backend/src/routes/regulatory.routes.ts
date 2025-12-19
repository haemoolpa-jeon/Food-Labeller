import { Router } from 'express';
import {
  getSupportedCountries,
  getCountryRegulations,
} from '../controllers/regulatory.controller';

const router = Router();

/**
 * GET /api/regulations/countries
 * Get list of all supported countries
 */
router.get('/countries', getSupportedCountries);

/**
 * GET /api/regulations/:countryCode
 * Get country-specific regulations
 */
router.get('/:countryCode', getCountryRegulations);

export default router;
