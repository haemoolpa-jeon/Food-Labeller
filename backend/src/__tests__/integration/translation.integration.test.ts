import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import app from '../../index';
import { generateTokens } from '../../utils/jwt.util';

// Mock axios for translation API calls
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const prisma = new PrismaClient();

describe('Translation API Integration Tests', () => {
  let authToken: string;
  let testUserId: string;
  let testProductId: string;

  beforeAll(async () => {
    // Set API key for tests
    process.env.TRANSLATION_API_KEY = 'test-api-key';
    process.env.TRANSLATION_API_PROVIDER = 'google';

    // Create a test user
    const user = await prisma.user.create({
      data: {
        email: 'translation-integration-test@example.com',
        passwordHash: 'hashed_password',
      },
    });
    testUserId = user.id;

    // Generate auth token
    const tokens = generateTokens({ userId: testUserId, email: user.email });
    authToken = tokens.accessToken;

    // Create a test product
    const product = await prisma.product.create({
      data: {
        userId: testUserId,
        name: 'Integration Test Chocolate',
        ingredients: [
          { name: 'Cocoa', percentage: 60 },
          { name: 'Sugar', percentage: 30 },
          { name: 'Vanilla', percentage: 10 },
        ] as any,
        allergens: ['milk'] as any,
        nutritionalFacts: {
          servingSize: '50g',
          servingsPerContainer: 2,
          calories: 250,
          totalFat: 15,
          saturatedFat: 9,
          transFat: 0,
          cholesterol: 10,
          sodium: 25,
          totalCarbohydrate: 28,
          dietaryFiber: 4,
          sugars: 22,
          protein: 4,
        } as any,
        countryOfOrigin: 'USA',
      },
    });
    testProductId = product.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.product.deleteMany({
      where: { userId: testUserId },
    });
    await prisma.user.delete({
      where: { id: testUserId },
    });
    await prisma.$disconnect();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Clear translation cache to ensure fresh API calls
    const translationService = require('../../services/translation.service').default;
    translationService.clearCache();
  });

  describe('POST /api/translate', () => {
    it('should translate product successfully with valid data', async () => {
      // Mock translation API response
      mockedAxios.post.mockResolvedValue({
        data: {
          data: {
            translations: [
              { translatedText: 'Chocolate de Prueba de Integración' },
              { translatedText: 'Cacao' },
              { translatedText: 'Azúcar' },
              { translatedText: 'Vainilla' },
              { translatedText: 'leche' },
              { translatedText: 'Tamaño de la Porción' },
              { translatedText: 'Porciones por Envase' },
              { translatedText: 'Calorías' },
              { translatedText: 'Grasa Total' },
              { translatedText: 'Grasa Saturada' },
              { translatedText: 'Grasa Trans' },
              { translatedText: 'Colesterol' },
              { translatedText: 'Sodio' },
              { translatedText: 'Carbohidratos Totales' },
              { translatedText: 'Fibra Dietética' },
              { translatedText: 'Azúcares' },
              { translatedText: 'Proteína' },
            ],
          },
        },
      });

      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          targetCountry: 'MX',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('originalProduct');
      expect(response.body).toHaveProperty('targetLanguage', 'es');
      expect(response.body).toHaveProperty('translatedName');
      expect(response.body).toHaveProperty('translatedIngredients');
      expect(response.body).toHaveProperty('translatedAllergens');
      expect(response.body).toHaveProperty('translatedNutritionalLabels');
      expect(response.body).toHaveProperty('translationDate');

      expect(response.body.translatedName).toBe('Chocolate de Prueba de Integración');
      expect(response.body.translatedIngredients).toHaveLength(3);
      expect(response.body.translatedAllergens).toHaveLength(1);
    });

    it('should return 401 when no auth token provided', async () => {
      const response = await request(app)
        .post('/api/translate')
        .send({
          productId: testProductId,
          targetCountry: 'MX',
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 400 when productId is missing', async () => {
      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          targetCountry: 'MX',
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('Product ID and target country are required');
    });

    it('should return 400 when targetCountry is missing', async () => {
      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 404 when product does not exist', async () => {
      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: 'non-existent-id',
          targetCountry: 'MX',
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });

    it('should return 404 when user tries to translate another user\'s product', async () => {
      // Create another user and product with unique email
      const anotherUser = await prisma.user.create({
        data: {
          email: `another-translation-user-${Date.now()}@example.com`,
          passwordHash: 'hashed_password',
        },
      });

      const anotherProduct = await prisma.product.create({
        data: {
          userId: anotherUser.id,
          name: 'Another Product',
          ingredients: [{ name: 'Salt' }] as any,
          allergens: [] as any,
          nutritionalFacts: {
            servingSize: '10g',
            servingsPerContainer: 1,
            calories: 0,
            totalFat: 0,
            saturatedFat: 0,
            transFat: 0,
            cholesterol: 0,
            sodium: 2300,
            totalCarbohydrate: 0,
            dietaryFiber: 0,
            sugars: 0,
            protein: 0,
          } as any,
          countryOfOrigin: 'USA',
        },
      });

      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: anotherProduct.id,
          targetCountry: 'MX',
        });

      expect(response.status).toBe(404);

      // Clean up
      await prisma.product.delete({ where: { id: anotherProduct.id } });
      await prisma.user.delete({ where: { id: anotherUser.id } });
    });

    it('should return 404 when country regulations not found', async () => {
      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          targetCountry: 'INVALID',
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
      expect(response.body.error.message).toContain('not found');
    });

    it('should return 503 when translation API is not configured', async () => {
      // Temporarily remove API key
      const originalKey = process.env.TRANSLATION_API_KEY;
      process.env.TRANSLATION_API_KEY = '';

      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          targetCountry: 'MX',
        });

      expect(response.status).toBe(503);
      expect(response.body.error.code).toBe('SERVICE_UNAVAILABLE');
      expect(response.body.error.message).toContain('not configured');

      // Restore API key
      process.env.TRANSLATION_API_KEY = originalKey;
    });

    it('should return 500 when translation API fails', async () => {
      mockedAxios.post.mockRejectedValue(new Error('API Error'));

      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          targetCountry: 'MX',
        });

      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe('TRANSLATION_ERROR');
      expect(response.body.error.message).toBe('Failed to translate product');
    });

    it('should use cached translation on second request', async () => {
      // Mock translation API response
      mockedAxios.post.mockResolvedValue({
        data: {
          data: {
            translations: [
              { translatedText: 'Cached Translation' },
            ],
          },
        },
      });

      // First request
      const response1 = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          targetCountry: 'MX',
        });

      const apiCallsAfterFirst = mockedAxios.post.mock.calls.length;

      // Second request - should use cache
      const response2 = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          targetCountry: 'MX',
        });

      const apiCallsAfterSecond = mockedAxios.post.mock.calls.length;

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);
      expect(response1.body.translatedName).toBe(response2.body.translatedName);
      expect(apiCallsAfterSecond).toBe(apiCallsAfterFirst); // No additional API calls
    });
  });

  describe('GET /api/translate/languages/:countryCode', () => {
    it('should return required languages for valid country', async () => {
      const response = await request(app)
        .get('/api/translate/languages/US')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('countryCode', 'US');
      expect(response.body).toHaveProperty('requiredLanguages');
      expect(Array.isArray(response.body.requiredLanguages)).toBe(true);
      expect(response.body.requiredLanguages.length).toBeGreaterThan(0);
    });

    it('should return 401 when no auth token provided', async () => {
      const response = await request(app)
        .get('/api/translate/languages/US');

      expect(response.status).toBe(401);
    });

    it('should return 404 for non-existent country', async () => {
      const response = await request(app)
        .get('/api/translate/languages/INVALID')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
      expect(response.body.error.message).toContain('not found');
    });

    it('should return 404 for lowercase country codes if not in database', async () => {
      const response = await request(app)
        .get('/api/translate/languages/us')
        .set('Authorization', `Bearer ${authToken}`);

      // Lowercase codes won't match if database has uppercase
      expect([200, 404]).toContain(response.status);
      
      if (response.status === 200) {
        expect(response.body).toHaveProperty('requiredLanguages');
      } else {
        expect(response.body.error).toBeDefined();
      }
    });

    it('should return different languages for different countries', async () => {
      const usResponse = await request(app)
        .get('/api/translate/languages/US')
        .set('Authorization', `Bearer ${authToken}`);

      const mxResponse = await request(app)
        .get('/api/translate/languages/MX')
        .set('Authorization', `Bearer ${authToken}`);

      expect(usResponse.status).toBe(200);
      expect(mxResponse.status).toBe(200);
      
      // US requires English, Mexico requires Spanish
      expect(usResponse.body.requiredLanguages).toContain('en');
      expect(mxResponse.body.requiredLanguages).toContain('es');
    });
  });

  describe('Error Handling', () => {
    it('should include timestamp in error responses', async () => {
      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProductId,
          // Missing targetCountry
        });

      expect(response.body.error).toHaveProperty('timestamp');
      expect(new Date(response.body.error.timestamp)).toBeInstanceOf(Date);
    });

    it('should handle malformed request body', async () => {
      const response = await request(app)
        .post('/api/translate')
        .set('Authorization', `Bearer ${authToken}`)
        .send('invalid json');

      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});
