import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../../index';

const prisma = new PrismaClient();

describe('Product API Integration Tests', () => {
  let accessToken: string;
  let userId: string;
  let productId: string;
  let anotherUserToken: string;
  let anotherUserId: string;

  const validProductData = {
    name: 'Integration Test Chocolate',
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
        email: 'product-integration-test@example.com',
        password: 'TestPassword123',
      });

    accessToken = registerResponse.body.tokens.accessToken;
    userId = registerResponse.body.user.id;

    // Register and login second user for authorization tests
    const anotherUserResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'another-product-user@example.com',
        password: 'TestPassword123',
      });

    anotherUserToken = anotherUserResponse.body.tokens.accessToken;
    anotherUserId = anotherUserResponse.body.user.id;
  });

  afterAll(async () => {
    // Clean up test data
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
    // Clean up products after each test
    await prisma.product.deleteMany({
      where: {
        OR: [{ userId }, { userId: anotherUserId }],
      },
    });
  });

  describe('POST /api/products', () => {
    it('should create a new product with valid data', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validProductData);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.userId).toBe(userId);
      expect(response.body.name).toBe(validProductData.name);
      expect(response.body.ingredients).toEqual(validProductData.ingredients);
      expect(response.body.allergens).toEqual(validProductData.allergens);
      expect(response.body.nutritionalFacts).toEqual(validProductData.nutritionalFacts);
      expect(response.body.countryOfOrigin).toBe(validProductData.countryOfOrigin);
      expect(response.body).toHaveProperty('createdAt');
      expect(response.body).toHaveProperty('updatedAt');

      productId = response.body.id;
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app)
        .post('/api/products')
        .send(validProductData);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Test Product',
          // Missing other required fields
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 400 for invalid product data', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validProductData,
          name: '', // Invalid empty name
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 400 for empty ingredients array', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validProductData,
          ingredients: [],
        });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toContain('At least one ingredient is required');
    });
  });

  describe('GET /api/products', () => {
    beforeEach(async () => {
      // Create test products
      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validProductData);

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...validProductData,
          name: 'Second Product',
        });
    });

    it('should retrieve all products for authenticated user', async () => {
      const response = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].userId).toBe(userId);
      expect(response.body[1].userId).toBe(userId);
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app).get('/api/products');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return empty array for user with no products', async () => {
      const response = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it('should only return products belonging to authenticated user', async () => {
      // Create product for another user
      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          ...validProductData,
          name: 'Another User Product',
        });

      // First user should only see their own products
      const response = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body.every((p: any) => p.userId === userId)).toBe(true);
    });
  });

  describe('GET /api/products/:id', () => {
    beforeEach(async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validProductData);

      productId = response.body.id;
    });

    it('should retrieve a single product by ID', async () => {
      const response = await request(app)
        .get(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(productId);
      expect(response.body.userId).toBe(userId);
      expect(response.body.name).toBe(validProductData.name);
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app).get(`/api/products/${productId}`);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .get('/api/products/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });

    it('should return 404 when user tries to access another user\'s product', async () => {
      const response = await request(app)
        .get(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
      expect(response.body.error.message).toContain('Unauthorized');
    });
  });

  describe('PUT /api/products/:id', () => {
    beforeEach(async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validProductData);

      productId = response.body.id;
    });

    it('should update product name', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Updated Product Name',
        });

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(productId);
      expect(response.body.name).toBe('Updated Product Name');
      expect(response.body.ingredients).toEqual(validProductData.ingredients);
    });

    it('should update multiple fields', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'New Name',
          countryOfOrigin: 'Canada',
        });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('New Name');
      expect(response.body.countryOfOrigin).toBe('Canada');
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .send({
          name: 'Updated Name',
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 400 when no fields provided for update', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('At least one field must be provided');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .put('/api/products/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Updated Name',
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });

    it('should return 404 when user tries to update another user\'s product', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          name: 'Hacked Name',
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
      expect(response.body.error.message).toContain('Unauthorized');
    });

    it('should return 400 for invalid update data', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '', // Invalid empty name
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('DELETE /api/products/:id', () => {
    beforeEach(async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validProductData);

      productId = response.body.id;
    });

    it('should delete a product', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);

      // Verify product is deleted
      const getResponse = await request(app)
        .get(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(getResponse.status).toBe(404);
    });

    it('should return 401 without authentication token', async () => {
      const response = await request(app).delete(`/api/products/${productId}`);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .delete('/api/products/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });

    it('should return 404 when user tries to delete another user\'s product', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
      expect(response.body.error.message).toContain('Unauthorized');
    });
  });

  describe('Authorization Tests', () => {
    let userOneProductId: string;
    let userTwoProductId: string;

    beforeEach(async () => {
      // Create products for both users
      const userOneResponse = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validProductData);
      userOneProductId = userOneResponse.body.id;

      const userTwoResponse = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          ...validProductData,
          name: 'User Two Product',
        });
      userTwoProductId = userTwoResponse.body.id;
    });

    it('should prevent user from reading another user\'s product', async () => {
      const response = await request(app)
        .get(`/api/products/${userTwoProductId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });

    it('should prevent user from updating another user\'s product', async () => {
      const response = await request(app)
        .put(`/api/products/${userTwoProductId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Hacked' });

      expect(response.status).toBe(404);
    });

    it('should prevent user from deleting another user\'s product', async () => {
      const response = await request(app)
        .delete(`/api/products/${userTwoProductId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);

      // Verify product still exists for the owner
      const verifyResponse = await request(app)
        .get(`/api/products/${userTwoProductId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`);

      expect(verifyResponse.status).toBe(200);
    });

    it('should allow user to access their own products', async () => {
      const getResponse = await request(app)
        .get(`/api/products/${userOneProductId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(getResponse.status).toBe(200);
      expect(getResponse.body.id).toBe(userOneProductId);
    });
  });
});
