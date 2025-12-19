import { Request, Response } from 'express';
import regulatoryService from '../services/regulatory.service';

/**
 * Get list of all supported countries
 */
export const getSupportedCountries = async (_req: Request, res: Response): Promise<void> => {
  try {
    const countries = await regulatoryService.getSupportedCountries();
    
    // Map to frontend expected format
    const mappedCountries = countries.map(country => ({
      code: country.countryCode,
      name: country.countryName,
    }));
    
    // Add cache control headers for 24 hours
    res.set('Cache-Control', 'public, max-age=86400');
    
    res.json({
      success: true,
      data: mappedCountries,
    });
  } catch (error) {
    console.error('Error fetching supported countries:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'FETCH_COUNTRIES_ERROR',
        message: 'Failed to fetch supported countries',
        timestamp: new Date(),
      },
    });
  }
};

/**
 * Get country-specific regulations
 */
export const getCountryRegulations = async (req: Request, res: Response): Promise<void> => {
  try {
    const { countryCode } = req.params;

    if (!countryCode) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_COUNTRY_CODE',
          message: 'Country code is required',
          timestamp: new Date(),
        },
      });
      return;
    }

    const regulation = await regulatoryService.getCountryRegulation(countryCode.toUpperCase());

    if (!regulation) {
      res.status(404).json({
        success: false,
        error: {
          code: 'REGULATION_NOT_FOUND',
          message: `Regulations not found for country: ${countryCode}`,
          timestamp: new Date(),
        },
      });
      return;
    }

    // Add cache control headers for 24 hours
    res.set('Cache-Control', 'public, max-age=86400');
    
    res.json({
      success: true,
      data: regulation,
    });
  } catch (error) {
    console.error('Error fetching country regulations:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'FETCH_REGULATIONS_ERROR',
        message: 'Failed to fetch country regulations',
        timestamp: new Date(),
      },
    });
  }
};
