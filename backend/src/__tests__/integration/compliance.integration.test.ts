import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../../index';

const prisma = new PrismaClient();

describe('Compliance API Integration Tests', () => {
  let accessToken: string;
  let userId: string;
  let productId: string;
  let anotherUserToken: string;
  let anotherUserId: string;
  let anotherUserProductId: string;

  const validProductData = {
    name: 'Compliance Test Chocolate',
    ingredients: [
      { name: 'Cocoa', percentage: 70 },
      { name: 'Sugar', percentage: 25 },
      { name: 'Milk', percentage: 5 },
    ],
    allergens: ['milk', 'soy'],
    nutritionalFacts: {
      servingSize: '40g',
      servingsPerContainer: 2,
      calories: 200,
      totalFat: 12,
      saturatedFat: 7,
      transFat: 0,
      cholesterol: 5,
      sodium: 20,
      totalCarbohydrate: 24,
      dietaryFiber: 3,
      sugars: 20,
      protein: 3,
    },
    countryOfOrigin: 'USA',
  };

  beforeAll(async () => {
    // Register and login first user
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'compliance-integration-test@example.com',
        password: 'TestPassword123',
      });

    accessToken = registerResponse.body.tokens.accessToken;
    userId = registerResponse.body.user.id;

    // Create a product for first user
    const productResponse = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(validProductData);

    productId = productResponse.body.id;

    // Register and login second user for authorization tests
    const anotherUserResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'another-compliance-user@example.com',
        password: 'TestPassword123',
      });

    anotherUserToken = anotherUserResponse.body.tokens.accessToken;
    anotherUserId = anotherUserResponse.body.user.id;

    // Create a product for second user
    const anotherProductResponse = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${anotherUserToken}`)
      .send({
        ...validProductData,
        name: 'Another User Product',
      });

    anotherUserProductId = anotherProductResponse.body.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.complianceCheck.deleteMany({
      where: {
        OR: [{ userId }, { userId: anotherUserId }],
      },
    });
    await prisma.product.deleteMany({
      where: {
        OR: [{ userId }, { userId: anotherUserId }],
      },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [{ id: userId }, { id: anotherUserId }],
      },
    });
    await prisma.$disconnect();
  });

  afterEach(async () => {
    // Clean up compliance checks after each test
    await prisma.complianceCheck.deleteMany({
      where: {
        OR: [{ userId }, { userId: anotherUserId }],
      },
    });
  });

  describe('POST /api/compliance/check', () => {
    it('should perform compliance check with valid data', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('complianceCheck');
      expect(response.body.complianceCheck).toHaveProperty('id');
      expect(response.body.complianceCheck.userId).toBe(userId);
      expect(response.body.complianceCheck.productId).toBe(productId);
      expect(response.body.complianceCheck.targetCountry).toBe('US');
      expect(response.body.complianceCheck).toHaveProperty('status');
      expect(response.body.complianceCheck).toHaveProperty('warnings');
      expect(response.body.complianceCheck).toHaveProperty('requiredCertifications');
      expect(response.body.complianceCheck).toHaveProperty('createdAt');
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .send({
          productId,
          targetCountry: 'US',
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 400 for missing productId', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          targetCountry: 'US',
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('Product ID');
    });

    it('should return 400 for missing targetCountry', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('target country');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId: 'non-existent-id',
          targetCountry: 'US',
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });

    it('should return 404 when user tries to check another user\'s product', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId: anotherUserProductId,
          targetCountry: 'US',
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
      expect(response.body.error.message).toContain('access denied');
    });

    it('should return 404 for unsupported country', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'INVALID',
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('REGULATIONS_NOT_FOUND');
      expect(response.body.error.message).toContain('Regulations not found');
    });

    it('should save compliance check to database', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });

      expect(response.status).toBe(200);
      const checkId = response.body.complianceCheck.id;

      // Verify it was saved
      const savedCheck = await prisma.complianceCheck.findUnique({
        where: { id: checkId },
      });

      expect(savedCheck).not.toBeNull();
      expect(savedCheck?.userId).toBe(userId);
      expect(savedCheck?.productId).toBe(productId);
    });

    it('should perform multiple checks for same product', async () => {
      const firstResponse = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });

      const secondResponse = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });

      expect(firstResponse.status).toBe(200);
      expect(secondResponse.status).toBe(200);
      expect(firstResponse.body.complianceCheck.targetCountry).toBe('US');
      expect(secondResponse.body.complianceCheck.targetCountry).toBe('US');
      expect(firstResponse.body.complianceCheck.id).not.toBe(secondResponse.body.complianceCheck.id);
    });
  });

  describe('GET /api/compliance/history', () => {
    beforeEach(async () => {
      // Create test compliance checks
      await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });

      await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });
    });

    it('should retrieve compliance history for authenticated user', async () => {
      const response = await request(app)
        .get('/api/compliance/history')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('product');
      expect(response.body[0].userId).toBe(userId);
      expect(response.body[1].userId).toBe(userId);
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app).get('/api/compliance/history');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return empty array for user with no checks', async () => {
      const response = await request(app)
        .get('/api/compliance/history')
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it('should only return checks belonging to authenticated user', async () => {
      // Create check for another user
      await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          productId: anotherUserProductId,
          targetCountry: 'US',
        });

      // First user should only see their own checks
      const response = await request(app)
        .get('/api/compliance/history')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body.every((c: any) => c.userId === userId)).toBe(true);
    });

    it('should return checks in descending order by creation date', async () => {
      const response = await request(app)
        .get('/api/compliance/history')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.length).toBeGreaterThan(1);
      
      const dates = response.body.map((c: any) => new Date(c.createdAt).getTime());
      for (let i = 0; i < dates.length - 1; i++) {
        expect(dates[i]).toBeGreaterThanOrEqual(dates[i + 1]);
      }
    });

    it('should include product details in history', async () => {
      const response = await request(app)
        .get('/api/compliance/history')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body[0].product).toBeDefined();
      expect(response.body[0].product.name).toBe(validProductData.name);
      expect(response.body[0].product.ingredients).toBeDefined();
    });
  });

  describe('GET /api/compliance/:id', () => {
    let checkId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });

      checkId = response.body.complianceCheck.id;
    });

    it('should retrieve a specific compliance check by ID', async () => {
      const response = await request(app)
        .get(`/api/compliance/${checkId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(checkId);
      expect(response.body.userId).toBe(userId);
      expect(response.body.productId).toBe(productId);
      expect(response.body).toHaveProperty('product');
      expect(response.body.product.name).toBe(validProductData.name);
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app).get(`/api/compliance/${checkId}`);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 404 for non-existent check', async () => {
      const response = await request(app)
        .get('/api/compliance/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('COMPLIANCE_CHECK_NOT_FOUND');
    });

    it('should return 404 when user tries to access another user\'s check', async () => {
      const response = await request(app)
        .get(`/api/compliance/${checkId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('COMPLIANCE_CHECK_NOT_FOUND');
      expect(response.body.error.message).toContain('access denied');
    });

    it('should include all compliance check details', async () => {
      const response = await request(app)
        .get(`/api/compliance/${checkId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('warnings');
      expect(response.body).toHaveProperty('requiredCertifications');
      expect(response.body).toHaveProperty('targetCountry');
      expect(response.body).toHaveProperty('createdAt');
    });
  });

  describe('Authorization Tests', () => {
    let userOneCheckId: string;
    let userTwoCheckId: string;

    beforeEach(async () => {
      // Create compliance checks for both users
      const userOneResponse = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId,
          targetCountry: 'US',
        });
      userOneCheckId = userOneResponse.body.complianceCheck.id;

      const userTwoResponse = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          productId: anotherUserProductId,
          targetCountry: 'US',
        });
      userTwoCheckId = userTwoResponse.body.complianceCheck.id;
    });

    it('should prevent user from reading another user\'s compliance check', async () => {
      const response = await request(app)
        .get(`/api/compliance/${userTwoCheckId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });

    it('should allow user to access their own compliance checks', async () => {
      const response = await request(app)
        .get(`/api/compliance/${userOneCheckId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(userOneCheckId);
    });

    it('should prevent user from checking another user\'s product', async () => {
      const response = await request(app)
        .post('/api/compliance/check')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          productId: anotherUserProductId,
          targetCountry: 'US',
        });

      expect(response.status).toBe(404);
    });
  });
});
