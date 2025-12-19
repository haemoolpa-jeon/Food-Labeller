import { PrismaClient } from '@prisma/client';
import complianceService from '../../services/compliance.service';
import { ProductResponse, Ingredient } from '../../types/product.types';
import { ComplianceResult } from '../../types/compliance.types';

const prisma = new PrismaClient();

describe('ComplianceService Unit Tests', () => {
  let testUserId: string;
  let testProductId: string;

  const validProduct: ProductResponse = {
    id: 'test-product-id',
    userId: 'test-user-id',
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
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeAll(async () => {
    // Create a test user
    const user = await prisma.user.create({
      data: {
        email: 'compliance-test-user@example.com',
        passwordHash: 'hashed_password',
      },
    });
    testUserId = user.id;

    // Create a test product
    const product = await prisma.product.create({
      data: {
        userId: testUserId,
        name: validProduct.name,
        ingredients: validProduct.ingredients as any,
        allergens: validProduct.allergens as any,
        nutritionalFacts: validProduct.nutritionalFacts as any,
        countryOfOrigin: validProduct.countryOfOrigin,
      },
    });
    testProductId = product.id;
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.complianceCheck.deleteMany({
      where: { userId: testUserId },
    });
    await prisma.product.deleteMany({
      where: { userId: testUserId },
    });
    await prisma.user.delete({
      where: { id: testUserId },
    });
    await prisma.$disconnect();
  });

  afterEach(async () => {
    // Clean up compliance checks after each test
    await prisma.complianceCheck.deleteMany({
      where: { userId: testUserId },
    });
  });

  describe('checkIngredient', () => {
    const mockBannedIngredients = [
      {
        name: 'Artificial Sweetener X',
        alternativeNames: ['ASX', 'Sweet-X'],
        casNumber: '12345-67-8',
        regulationReference: 'FDA-2023-001',
        reason: 'Potential health risks',
      },
    ];

    const mockRestrictedIngredients = [
      {
        name: 'Caffeine',
        casNumber: '58-08-2',
        maxPercentage: 0.02,
        requiresCertification: true,
        certificationDetails: 'Requires caffeine content certification',
        regulationReference: 'FDA-2023-002',
      },
    ];

    it('should detect banned ingredient by name', async () => {
      const ingredient: Ingredient = { name: 'Artificial Sweetener X' };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isBanned).toBe(true);
      expect(result.isRestricted).toBe(false);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].type).toBe('banned_ingredient');
      expect(result.warnings[0].severity).toBe('error');
      expect(result.warnings[0].ingredient).toBe('Artificial Sweetener X');
    });

    it('should detect banned ingredient by alternative name', async () => {
      const ingredient: Ingredient = { name: 'ASX' };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isBanned).toBe(true);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].message).toContain('banned');
    });

    it('should detect banned ingredient by CAS number', async () => {
      const ingredient: Ingredient = { 
        name: 'Unknown Sweetener',
        casNumber: '12345-67-8'
      };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isBanned).toBe(true);
      expect(result.warnings).toHaveLength(1);
    });

    it('should detect restricted ingredient exceeding maximum percentage', async () => {
      const ingredient: Ingredient = { 
        name: 'Caffeine',
        percentage: 0.05  // Exceeds 0.02% limit
      };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isBanned).toBe(false);
      expect(result.isRestricted).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
      
      const percentageWarning = result.warnings.find(w => 
        w.severity === 'error' && w.message.includes('exceeds')
      );
      expect(percentageWarning).toBeDefined();
    });

    it('should warn about restricted ingredient without percentage specified', async () => {
      const ingredient: Ingredient = { 
        name: 'Caffeine'
        // No percentage specified
      };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isRestricted).toBe(true);
      const percentageWarning = result.warnings.find(w => 
        w.message.includes('Please specify the percentage')
      );
      expect(percentageWarning).toBeDefined();
      expect(percentageWarning?.severity).toBe('warning');
    });

    it('should accept restricted ingredient within allowed limits', async () => {
      const ingredient: Ingredient = { 
        name: 'Caffeine',
        percentage: 0.01  // Within 0.02% limit
      };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isRestricted).toBe(true);
      const infoWarning = result.warnings.find(w => 
        w.severity === 'info' && w.message.includes('within allowed limits')
      );
      expect(infoWarning).toBeDefined();
    });

    it('should warn about certification requirement for restricted ingredient', async () => {
      const ingredient: Ingredient = { 
        name: 'Caffeine',
        percentage: 0.01
      };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      const certWarning = result.warnings.find(w => 
        w.type === 'missing_certification'
      );
      expect(certWarning).toBeDefined();
      expect(certWarning?.message).toContain('requires certification');
    });

    it('should return no warnings for allowed ingredient', async () => {
      const ingredient: Ingredient = { name: 'Salt', percentage: 1 };
      
      const result = await complianceService.checkIngredient(
        ingredient,
        'US',
        mockBannedIngredients,
        mockRestrictedIngredients
      );

      expect(result.isBanned).toBe(false);
      expect(result.isRestricted).toBe(false);
      expect(result.warnings).toHaveLength(0);
    });
  });

  describe('calculateComplianceStatus', () => {
    it('should return prohibited status when error warnings exist', () => {
      const warnings = [
        {
          type: 'banned_ingredient' as const,
          severity: 'error' as const,
          ingredient: 'Test',
          message: 'Banned',
          regulationReference: 'REF-001',
        },
      ];

      const status = complianceService.calculateComplianceStatus(warnings);
      expect(status).toBe('prohibited');
    });

    it('should return warning status when only warning severity exists', () => {
      const warnings = [
        {
          type: 'restricted_ingredient' as const,
          severity: 'warning' as const,
          ingredient: 'Test',
          message: 'Warning',
          regulationReference: 'REF-001',
        },
      ];

      const status = complianceService.calculateComplianceStatus(warnings);
      expect(status).toBe('warning');
    });

    it('should return approved status when only info warnings exist', () => {
      const warnings = [
        {
          type: 'restricted_ingredient' as const,
          severity: 'info' as const,
          ingredient: 'Test',
          message: 'Info',
          regulationReference: 'REF-001',
        },
      ];

      const status = complianceService.calculateComplianceStatus(warnings);
      expect(status).toBe('approved');
    });

    it('should return approved status when no warnings exist', () => {
      const warnings: any[] = [];

      const status = complianceService.calculateComplianceStatus(warnings);
      expect(status).toBe('approved');
    });

    it('should prioritize error over warning', () => {
      const warnings = [
        {
          type: 'restricted_ingredient' as const,
          severity: 'warning' as const,
          ingredient: 'Test1',
          message: 'Warning',
          regulationReference: 'REF-001',
        },
        {
          type: 'banned_ingredient' as const,
          severity: 'error' as const,
          ingredient: 'Test2',
          message: 'Error',
          regulationReference: 'REF-002',
        },
      ];

      const status = complianceService.calculateComplianceStatus(warnings);
      expect(status).toBe('prohibited');
    });
  });

  describe('validateProduct', () => {
    it('should validate product with all allowed ingredients', async () => {
      const product: ProductResponse = {
        ...validProduct,
        ingredients: [
          { name: 'Cocoa', percentage: 70 },
          { name: 'Sugar', percentage: 30 },
        ],
      };

      const result = await complianceService.validateProduct(product, 'US');

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('warnings');
      expect(result).toHaveProperty('requiredCertifications');
      expect(result).toHaveProperty('checkedAt');
      expect(result.status).toBe('approved');
    });

    it('should throw error for unsupported country', async () => {
      await expect(
        complianceService.validateProduct(validProduct, 'INVALID')
      ).rejects.toThrow('Regulations not found for country: INVALID');
    });
  });

  describe('saveComplianceCheck', () => {
    it('should save compliance check to database', async () => {
      const result: ComplianceResult = {
        status: 'approved',
        warnings: [],
        requiredCertifications: [
          {
            name: 'FDA Registration',
            description: 'Test cert',
            issuingAuthority: 'FDA',
            required: true,
          },
        ],
        checkedAt: new Date(),
      };

      const saved = await complianceService.saveComplianceCheck(
        testUserId,
        testProductId,
        'US',
        result
      );

      expect(saved).toHaveProperty('id');
      expect(saved.userId).toBe(testUserId);
      expect(saved.productId).toBe(testProductId);
      expect(saved.targetCountry).toBe('US');
      expect(saved.status).toBe('approved');
      expect(saved.warnings).toEqual([]);
      expect(saved.requiredCertifications).toHaveLength(1);
    });
  });

  describe('getComplianceHistory', () => {
    beforeEach(async () => {
      // Create test compliance checks
      const result: ComplianceResult = {
        status: 'approved',
        warnings: [],
        requiredCertifications: [],
        checkedAt: new Date(),
      };

      await complianceService.saveComplianceCheck(
        testUserId,
        testProductId,
        'US',
        result
      );

      await complianceService.saveComplianceCheck(
        testUserId,
        testProductId,
        'EU',
        result
      );
    });

    it('should retrieve all compliance checks for a user', async () => {
      const history = await complianceService.getComplianceHistory(testUserId);

      expect(history).toHaveLength(2);
      expect(history[0]).toHaveProperty('product');
      expect(history[0].userId).toBe(testUserId);
      expect(history[1].userId).toBe(testUserId);
    });

    it('should return empty array for user with no checks', async () => {
      const newUser = await prisma.user.create({
        data: {
          email: 'no-checks@example.com',
          passwordHash: 'hashed_password',
        },
      });

      const history = await complianceService.getComplianceHistory(newUser.id);

      expect(history).toHaveLength(0);

      await prisma.user.delete({ where: { id: newUser.id } });
    });

    it('should return checks in descending order by creation date', async () => {
      const history = await complianceService.getComplianceHistory(testUserId);

      expect(history[0].createdAt.getTime()).toBeGreaterThanOrEqual(
        history[1].createdAt.getTime()
      );
    });
  });

  describe('getComplianceCheckById', () => {
    let checkId: string;

    beforeEach(async () => {
      const result: ComplianceResult = {
        status: 'warning',
        warnings: [
          {
            type: 'restricted_ingredient',
            severity: 'warning',
            ingredient: 'Test',
            message: 'Test warning',
            regulationReference: 'REF-001',
          },
        ],
        requiredCertifications: [],
        checkedAt: new Date(),
      };

      const saved = await complianceService.saveComplianceCheck(
        testUserId,
        testProductId,
        'US',
        result
      );
      checkId = saved.id;
    });

    it('should retrieve a specific compliance check by ID', async () => {
      const check = await complianceService.getComplianceCheckById(testUserId, checkId);

      expect(check).not.toBeNull();
      expect(check?.id).toBe(checkId);
      expect(check?.userId).toBe(testUserId);
      expect(check?.status).toBe('warning');
      expect(check?.product).toBeDefined();
    });

    it('should return null for non-existent check', async () => {
      const check = await complianceService.getComplianceCheckById(
        testUserId,
        'non-existent-id'
      );

      expect(check).toBeNull();
    });

    it('should return null when user tries to access another user\'s check', async () => {
      const anotherUser = await prisma.user.create({
        data: {
          email: 'another-compliance-user@example.com',
          passwordHash: 'hashed_password',
        },
      });

      const check = await complianceService.getComplianceCheckById(anotherUser.id, checkId);

      expect(check).toBeNull();

      await prisma.user.delete({ where: { id: anotherUser.id } });
    });
  });
});
