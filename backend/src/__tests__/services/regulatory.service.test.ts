import { PrismaClient } from '@prisma/client';
import regulatoryService from '../../services/regulatory.service';

const prisma = new PrismaClient();

describe('RegulatoryService Unit Tests', () => {
  beforeAll(async () => {
    // Ensure test data exists
    const existingUS = await prisma.countryRegulation.findUnique({
      where: { countryCode: 'US' },
    });

    if (!existingUS) {
      await prisma.countryRegulation.create({
        data: {
          countryCode: 'US',
          countryName: 'United States',
          requiredLanguages: ['en'],
          bannedIngredients: [
            {
              name: 'Sassafras Oil',
              alternativeNames: ['Safrole Oil'],
              casNumber: '8006-80-2',
              regulationReference: 'FDA 21 CFR 189.180',
              reason: 'Contains safrole, a carcinogen',
            },
          ],
          restrictedIngredients: [
            {
              name: 'Sulfur Dioxide',
              maxPercentage: 0.001,
              requiresCertification: false,
              regulationReference: 'FDA 21 CFR 182.3862',
            },
          ],
          labelingRequirements: [
            {
              type: 'nutritional_format',
              specification: 'FDA Nutrition Facts label format',
              mandatory: true,
            },
          ],
          requiredMarks: [
            {
              name: 'FDA Registration',
              imageUrl: '',
              placement: 'any',
              minimumSize: 'N/A',
              description: 'Facility must be registered with FDA',
            },
          ],
        },
      });
    }

    const existingDE = await prisma.countryRegulation.findUnique({
      where: { countryCode: 'DE' },
    });

    if (!existingDE) {
      await prisma.countryRegulation.create({
        data: {
          countryCode: 'DE',
          countryName: 'Germany (EU)',
          requiredLanguages: ['de'],
          bannedIngredients: [
            {
              name: 'Titanium Dioxide (E171)',
              alternativeNames: ['E171', 'TiO2'],
              casNumber: '13463-67-7',
              regulationReference: 'EU Regulation 2022/63',
              reason: 'Banned as food additive since 2022',
            },
          ],
          restrictedIngredients: [
            {
              name: 'Sunset Yellow (E110)',
              maxPercentage: 0.01,
              requiresCertification: false,
              regulationReference: 'EU Regulation 1333/2008',
            },
          ],
          labelingRequirements: [
            {
              type: 'allergen_display',
              specification: 'Must be highlighted in ingredient list (14 EU allergens)',
              mandatory: true,
            },
          ],
          requiredMarks: [
            {
              name: 'CE Mark',
              imageUrl: '',
              placement: 'front',
              minimumSize: '5mm',
              description: 'Conformité Européenne - EU conformity',
            },
          ],
        },
      });
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(() => {
    // Clear cache before each test
    regulatoryService.clearCache();
  });

  describe('getCountryRegulation', () => {
    it('should retrieve country regulation from database', async () => {
      const regulation = await regulatoryService.getCountryRegulation('US');

      expect(regulation).not.toBeNull();
      expect(regulation?.countryCode).toBe('US');
      expect(regulation?.countryName).toBe('United States');
      expect(regulation?.requiredLanguages).toEqual(['en']);
      expect(Array.isArray(regulation?.bannedIngredients)).toBe(true);
      expect(Array.isArray(regulation?.restrictedIngredients)).toBe(true);
      expect(Array.isArray(regulation?.labelingRequirements)).toBe(true);
      expect(Array.isArray(regulation?.requiredMarks)).toBe(true);
    });

    it('should return null for non-existent country', async () => {
      const regulation = await regulatoryService.getCountryRegulation('XX');

      expect(regulation).toBeNull();
    });

    it('should cache regulation data after first retrieval', async () => {
      // First call - should hit database
      const firstCall = await regulatoryService.getCountryRegulation('US');
      expect(firstCall).not.toBeNull();

      // Second call - should hit cache
      const secondCall = await regulatoryService.getCountryRegulation('US');
      expect(secondCall).not.toBeNull();
      expect(secondCall).toEqual(firstCall);
    });
  });

  describe('getSupportedCountries', () => {
    it('should retrieve list of all supported countries', async () => {
      const countries = await regulatoryService.getSupportedCountries();

      expect(Array.isArray(countries)).toBe(true);
      expect(countries.length).toBeGreaterThan(0);
      expect(countries[0]).toHaveProperty('countryCode');
      expect(countries[0]).toHaveProperty('countryName');
    });

    it('should return countries in alphabetical order', async () => {
      const countries = await regulatoryService.getSupportedCountries();

      for (let i = 1; i < countries.length; i++) {
        expect(countries[i].countryName >= countries[i - 1].countryName).toBe(true);
      }
    });

    it('should cache supported countries list', async () => {
      // First call
      const firstCall = await regulatoryService.getSupportedCountries();
      
      // Second call - should return same data from cache
      const secondCall = await regulatoryService.getSupportedCountries();
      
      expect(secondCall).toEqual(firstCall);
    });
  });

  describe('getBannedIngredients', () => {
    it('should retrieve banned ingredients for a country', async () => {
      const bannedIngredients = await regulatoryService.getBannedIngredients('US');

      expect(Array.isArray(bannedIngredients)).toBe(true);
      expect(bannedIngredients.length).toBeGreaterThan(0);
      expect(bannedIngredients[0]).toHaveProperty('name');
      expect(bannedIngredients[0]).toHaveProperty('reason');
    });

    it('should throw error for non-existent country', async () => {
      await expect(regulatoryService.getBannedIngredients('XX')).rejects.toThrow(
        'Regulations not found for country: XX'
      );
    });
  });

  describe('getRestrictedIngredients', () => {
    it('should retrieve restricted ingredients for a country', async () => {
      const restrictedIngredients = await regulatoryService.getRestrictedIngredients('US');

      expect(Array.isArray(restrictedIngredients)).toBe(true);
      expect(restrictedIngredients.length).toBeGreaterThan(0);
      expect(restrictedIngredients[0]).toHaveProperty('name');
    });

    it('should throw error for non-existent country', async () => {
      await expect(regulatoryService.getRestrictedIngredients('XX')).rejects.toThrow(
        'Regulations not found for country: XX'
      );
    });
  });

  describe('getLabelingRequirements', () => {
    it('should retrieve labeling requirements for a country', async () => {
      const labelingRequirements = await regulatoryService.getLabelingRequirements('US');

      expect(Array.isArray(labelingRequirements)).toBe(true);
      expect(labelingRequirements.length).toBeGreaterThan(0);
      expect(labelingRequirements[0]).toHaveProperty('field');
      expect(labelingRequirements[0]).toHaveProperty('format');
      expect(labelingRequirements[0]).toHaveProperty('mandatory');
    });

    it('should throw error for non-existent country', async () => {
      await expect(regulatoryService.getLabelingRequirements('XX')).rejects.toThrow(
        'Regulations not found for country: XX'
      );
    });
  });

  describe('getRequiredMarks', () => {
    it('should retrieve required regulatory marks for a country', async () => {
      const requiredMarks = await regulatoryService.getRequiredMarks('US');

      expect(Array.isArray(requiredMarks)).toBe(true);
      expect(requiredMarks.length).toBeGreaterThan(0);
      expect(requiredMarks[0]).toHaveProperty('name');
      expect(requiredMarks[0]).toHaveProperty('description');
    });

    it('should throw error for non-existent country', async () => {
      await expect(regulatoryService.getRequiredMarks('XX')).rejects.toThrow(
        'Regulations not found for country: XX'
      );
    });
  });

  describe('clearCache', () => {
    it('should clear cache for specific country', async () => {
      // Load data into cache
      await regulatoryService.getCountryRegulation('US');
      
      // Clear cache for US
      regulatoryService.clearCache('US');
      
      // Next call should fetch from database again
      const regulation = await regulatoryService.getCountryRegulation('US');
      expect(regulation).not.toBeNull();
    });

    it('should clear all cache when no country specified', async () => {
      // Load data into cache
      await regulatoryService.getCountryRegulation('US');
      await regulatoryService.getSupportedCountries();
      
      // Clear all cache
      regulatoryService.clearCache();
      
      // Next calls should fetch from database again
      const regulation = await regulatoryService.getCountryRegulation('US');
      const countries = await regulatoryService.getSupportedCountries();
      
      expect(regulation).not.toBeNull();
      expect(countries.length).toBeGreaterThan(0);
    });
  });
});
