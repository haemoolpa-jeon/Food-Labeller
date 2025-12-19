import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../../index';

const prisma = new PrismaClient();

describe('Regulatory API Integration Tests', () => {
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

  describe('GET /api/regulations/countries', () => {
    it('should return list of supported countries', async () => {
      const response = await request(app).get('/api/regulations/countries');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0]).toHaveProperty('code');
      expect(response.body.data[0]).toHaveProperty('name');
    });

    it('should include cache control headers', async () => {
      const response = await request(app).get('/api/regulations/countries');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('public, max-age=86400');
    });

    it('should return countries in alphabetical order', async () => {
      const response = await request(app).get('/api/regulations/countries');

      expect(response.status).toBe(200);
      const countries = response.body.data;

      for (let i = 1; i < countries.length; i++) {
        expect(countries[i].name >= countries[i - 1].name).toBe(true);
      }
    });
  });

  describe('GET /api/regulations/:countryCode', () => {
    it('should return regulations for valid country code', async () => {
      const response = await request(app).get('/api/regulations/US');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('countryCode', 'US');
      expect(response.body.data).toHaveProperty('countryName', 'United States');
      expect(response.body.data).toHaveProperty('requiredLanguages');
      expect(response.body.data).toHaveProperty('bannedIngredients');
      expect(response.body.data).toHaveProperty('restrictedIngredients');
      expect(response.body.data).toHaveProperty('labelingRequirements');
      expect(response.body.data).toHaveProperty('requiredMarks');
      expect(response.body.data).toHaveProperty('lastUpdated');
    });

    it('should handle lowercase country codes', async () => {
      const response = await request(app).get('/api/regulations/us');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.countryCode).toBe('US');
    });

    it('should include cache control headers', async () => {
      const response = await request(app).get('/api/regulations/US');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('public, max-age=86400');
    });

    it('should return 404 for non-existent country', async () => {
      const response = await request(app).get('/api/regulations/XX');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REGULATION_NOT_FOUND');
      expect(response.body.error.message).toContain('Regulations not found for country: XX');
    });

    it('should return complete banned ingredients data', async () => {
      const response = await request(app).get('/api/regulations/US');

      expect(response.status).toBe(200);
      const bannedIngredients = response.body.data.bannedIngredients;
      
      expect(Array.isArray(bannedIngredients)).toBe(true);
      expect(bannedIngredients.length).toBeGreaterThan(0);
      expect(bannedIngredients[0]).toHaveProperty('name');
      expect(bannedIngredients[0]).toHaveProperty('reason');
    });

    it('should return complete restricted ingredients data', async () => {
      const response = await request(app).get('/api/regulations/US');

      expect(response.status).toBe(200);
      const restrictedIngredients = response.body.data.restrictedIngredients;
      
      expect(Array.isArray(restrictedIngredients)).toBe(true);
      expect(restrictedIngredients.length).toBeGreaterThan(0);
      expect(restrictedIngredients[0]).toHaveProperty('name');
    });

    it('should return complete labeling requirements data', async () => {
      const response = await request(app).get('/api/regulations/US');

      expect(response.status).toBe(200);
      const labelingRequirements = response.body.data.labelingRequirements;
      
      expect(Array.isArray(labelingRequirements)).toBe(true);
      expect(labelingRequirements.length).toBeGreaterThan(0);
      expect(labelingRequirements[0]).toHaveProperty('field');
      expect(labelingRequirements[0]).toHaveProperty('format');
      expect(labelingRequirements[0]).toHaveProperty('mandatory');
    });

    it('should return complete regulatory marks data', async () => {
      const response = await request(app).get('/api/regulations/US');

      expect(response.status).toBe(200);
      const requiredMarks = response.body.data.requiredMarks;
      
      expect(Array.isArray(requiredMarks)).toBe(true);
      expect(requiredMarks.length).toBeGreaterThan(0);
      expect(requiredMarks[0]).toHaveProperty('name');
      expect(requiredMarks[0]).toHaveProperty('description');
    });

    it('should return different regulations for different countries', async () => {
      const usResponse = await request(app).get('/api/regulations/US');
      const deResponse = await request(app).get('/api/regulations/DE');

      expect(usResponse.status).toBe(200);
      expect(deResponse.status).toBe(200);
      
      expect(usResponse.body.data.countryCode).toBe('US');
      expect(deResponse.body.data.countryCode).toBe('DE');
      
      expect(usResponse.body.data.countryName).not.toBe(deResponse.body.data.countryName);
      expect(usResponse.body.data.requiredLanguages).not.toEqual(deResponse.body.data.requiredLanguages);
    });
  });

  describe('Error Handling', () => {
    it('should handle server errors gracefully', async () => {
      // Test with invalid route to trigger error handling
      const response = await request(app).get('/api/regulations/');

      expect(response.status).toBe(404);
    });
  });
});
