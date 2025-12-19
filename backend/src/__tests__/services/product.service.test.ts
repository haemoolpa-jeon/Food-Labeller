import { PrismaClient } from '@prisma/client';
import { ProductService } from '../../services/product.service';
import { ProductInput } from '../../types/product.types';

const prisma = new PrismaClient();
const productService = new ProductService();

describe('ProductService Unit Tests', () => {
  let testUserId: string;
  let testProductId: string;

  const validProductInput: ProductInput = {
    name: 'Test Chocolate Bar',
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
    // Create a test user
    const user = await prisma.user.create({
      data: {
        email: 'product-test-user@example.com',
        passwordHash: 'hashed_password',
      },
    });
    testUserId = user.id;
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

  afterEach(async () => {
    // Clean up products after each test
    await prisma.product.deleteMany({
      where: { userId: testUserId },
    });
  });

  describe('saveProduct', () => {
    it('should create a new product with valid input', async () => {
      const product = await productService.saveProduct(testUserId, validProductInput);

      expect(product).toHaveProperty('id');
      expect(product.userId).toBe(testUserId);
      expect(product.name).toBe(validProductInput.name);
      expect(product.ingredients).toEqual(validProductInput.ingredients);
      expect(product.allergens).toEqual(validProductInput.allergens);
      expect(product.nutritionalFacts).toEqual(validProductInput.nutritionalFacts);
      expect(product.countryOfOrigin).toBe(validProductInput.countryOfOrigin);
      expect(product).toHaveProperty('createdAt');
      expect(product).toHaveProperty('updatedAt');

      testProductId = product.id;
    });

    it('should throw error for missing product name', async () => {
      const invalidInput = { ...validProductInput, name: '' };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'Product name is required'
      );
    });

    it('should throw error for empty ingredients array', async () => {
      const invalidInput = { ...validProductInput, ingredients: [] };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'At least one ingredient is required'
      );
    });

    it('should throw error for ingredient without name', async () => {
      const invalidInput = {
        ...validProductInput,
        ingredients: [{ name: '', percentage: 50 }],
      };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'Ingredient at position 1 must have a name'
      );
    });

    it('should throw error for invalid ingredient percentage', async () => {
      const invalidInput = {
        ...validProductInput,
        ingredients: [{ name: 'Sugar', percentage: 150 }],
      };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'Ingredient percentage must be between 0 and 100'
      );
    });

    it('should throw error for missing nutritional facts', async () => {
      const invalidInput = { ...validProductInput, nutritionalFacts: undefined as any };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'Nutritional facts are required'
      );
    });

    it('should throw error for invalid servings per container', async () => {
      const invalidInput = {
        ...validProductInput,
        nutritionalFacts: { ...validProductInput.nutritionalFacts, servingsPerContainer: 0 },
      };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'Servings per container must be greater than 0'
      );
    });

    it('should throw error for negative nutritional value', async () => {
      const invalidInput = {
        ...validProductInput,
        nutritionalFacts: { ...validProductInput.nutritionalFacts, calories: -10 },
      };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'calories must be a non-negative number'
      );
    });

    it('should throw error for missing country of origin', async () => {
      const invalidInput = { ...validProductInput, countryOfOrigin: '' };

      await expect(productService.saveProduct(testUserId, invalidInput)).rejects.toThrow(
        'Country of origin is required'
      );
    });
  });

  describe('getProducts', () => {
    beforeEach(async () => {
      // Create test products
      await productService.saveProduct(testUserId, validProductInput);
      await productService.saveProduct(testUserId, {
        ...validProductInput,
        name: 'Second Product',
      });
    });

    it('should retrieve all products for a user', async () => {
      const products = await productService.getProducts(testUserId);

      expect(products).toHaveLength(2);
      expect(products[0].userId).toBe(testUserId);
      expect(products[1].userId).toBe(testUserId);
    });

    it('should return empty array for user with no products', async () => {
      const newUser = await prisma.user.create({
        data: {
          email: 'empty-products@example.com',
          passwordHash: 'hashed_password',
        },
      });

      const products = await productService.getProducts(newUser.id);

      expect(products).toHaveLength(0);

      await prisma.user.delete({ where: { id: newUser.id } });
    });

    it('should return products in descending order by creation date', async () => {
      const products = await productService.getProducts(testUserId);

      expect(products[0].name).toBe('Second Product');
      expect(products[1].name).toBe('Test Chocolate Bar');
    });
  });

  describe('getProduct', () => {
    beforeEach(async () => {
      const product = await productService.saveProduct(testUserId, validProductInput);
      testProductId = product.id;
    });

    it('should retrieve a single product by ID', async () => {
      const product = await productService.getProduct(testUserId, testProductId);

      expect(product.id).toBe(testProductId);
      expect(product.userId).toBe(testUserId);
      expect(product.name).toBe(validProductInput.name);
    });

    it('should throw error for non-existent product', async () => {
      await expect(
        productService.getProduct(testUserId, 'non-existent-id')
      ).rejects.toThrow('Product not found');
    });

    it('should throw error when user tries to access another user\'s product', async () => {
      const anotherUser = await prisma.user.create({
        data: {
          email: 'another-user@example.com',
          passwordHash: 'hashed_password',
        },
      });

      await expect(
        productService.getProduct(anotherUser.id, testProductId)
      ).rejects.toThrow('Unauthorized access to product');

      await prisma.user.delete({ where: { id: anotherUser.id } });
    });
  });

  describe('updateProduct', () => {
    beforeEach(async () => {
      const product = await productService.saveProduct(testUserId, validProductInput);
      testProductId = product.id;
    });

    it('should update product name', async () => {
      const updatedProduct = await productService.updateProduct(testUserId, testProductId, {
        name: 'Updated Chocolate Bar',
      });

      expect(updatedProduct.name).toBe('Updated Chocolate Bar');
      expect(updatedProduct.ingredients).toEqual(validProductInput.ingredients);
    });

    it('should update product ingredients', async () => {
      const newIngredients = [{ name: 'Dark Cocoa', percentage: 80 }];
      const updatedProduct = await productService.updateProduct(testUserId, testProductId, {
        ingredients: newIngredients,
      });

      expect(updatedProduct.ingredients).toEqual(newIngredients);
      expect(updatedProduct.name).toBe(validProductInput.name);
    });

    it('should update multiple fields at once', async () => {
      const updatedProduct = await productService.updateProduct(testUserId, testProductId, {
        name: 'New Name',
        countryOfOrigin: 'Canada',
      });

      expect(updatedProduct.name).toBe('New Name');
      expect(updatedProduct.countryOfOrigin).toBe('Canada');
    });

    it('should throw error for non-existent product', async () => {
      await expect(
        productService.updateProduct(testUserId, 'non-existent-id', { name: 'New Name' })
      ).rejects.toThrow('Product not found');
    });

    it('should throw error when user tries to update another user\'s product', async () => {
      const anotherUser = await prisma.user.create({
        data: {
          email: 'another-user-update@example.com',
          passwordHash: 'hashed_password',
        },
      });

      await expect(
        productService.updateProduct(anotherUser.id, testProductId, { name: 'Hacked Name' })
      ).rejects.toThrow('Unauthorized access to product');

      await prisma.user.delete({ where: { id: anotherUser.id } });
    });

    it('should validate updated data', async () => {
      await expect(
        productService.updateProduct(testUserId, testProductId, { name: '' })
      ).rejects.toThrow('Product name is required');
    });
  });

  describe('deleteProduct', () => {
    beforeEach(async () => {
      const product = await productService.saveProduct(testUserId, validProductInput);
      testProductId = product.id;
    });

    it('should delete a product', async () => {
      await productService.deleteProduct(testUserId, testProductId);

      await expect(
        productService.getProduct(testUserId, testProductId)
      ).rejects.toThrow('Product not found');
    });

    it('should throw error for non-existent product', async () => {
      await expect(
        productService.deleteProduct(testUserId, 'non-existent-id')
      ).rejects.toThrow('Product not found');
    });

    it('should throw error when user tries to delete another user\'s product', async () => {
      const anotherUser = await prisma.user.create({
        data: {
          email: 'another-user-delete@example.com',
          passwordHash: 'hashed_password',
        },
      });

      await expect(
        productService.deleteProduct(anotherUser.id, testProductId)
      ).rejects.toThrow('Unauthorized access to product');

      await prisma.user.delete({ where: { id: anotherUser.id } });
    });
  });
});
