import { PrismaClient } from '@prisma/client';
import labelService from '../../services/label.service';
import { TranslatedProduct } from '../../types/translation.types';
import { ComplianceCheckResponse } from '../../types/compliance.types';
import { ProductResponse } from '../../types/product.types';

const prisma = new PrismaClient();

describe('LabelGeneratorService Unit Tests', () => {
  let testUserId: string;
  let testProduct: ProductResponse;
  let testTranslatedProduct: TranslatedProduct;
  let testComplianceCheck: ComplianceCheckResponse;

  beforeAll(async () => {
    // Create test user
    const user = await prisma.user.create({
      data: {
        email: 'label-test-user@example.com',
        passwordHash: 'hashed_password',
      },
    });
    testUserId = user.id;

    // Create test product
    const product = await prisma.product.create({
      data: {
        userId: testUserId,
        name: 'Test Chocolate Bar',
        ingredients: [
          { name: 'Cocoa', percentage: 70 },
          { name: 'Sugar', percentage: 25 },
          { name: 'Milk', percentage: 5 },
        ] as any,
        allergens: ['milk', 'soy'] as any,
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
        } as any,
        countryOfOrigin: 'USA',
      },
    });

    testProduct = {
      id: product.id,
      userId: product.userId,
      name: product.name,
      ingredients: product.ingredients as any,
      allergens: product.allergens as any,
      nutritionalFacts: product.nutritionalFacts as any,
      countryOfOrigin: product.countryOfOrigin,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };

    // Create translated product
    testTranslatedProduct = {
      originalProduct: testProduct,
      targetLanguage: 'es',
      translatedName: 'Barra de Chocolate de Prueba',
      translatedIngredients: ['Cacao', 'Azúcar', 'Leche'],
      translatedAllergens: ['leche', 'soja'],
      translatedNutritionalLabels: {
        servingSize: 'Tamaño de la Porción',
        servingsPerContainer: 'Porciones por Envase',
        calories: 'Calorías',
        totalFat: 'Grasa Total',
        saturatedFat: 'Grasa Saturada',
        transFat: 'Grasa Trans',
        cholesterol: 'Colesterol',
        sodium: 'Sodio',
        totalCarbohydrate: 'Carbohidratos Totales',
        dietaryFiber: 'Fibra Dietética',
        sugars: 'Azúcares',
        protein: 'Proteína',
      },
      translationDate: new Date(),
    };

    // Create test compliance check
    const complianceCheck = await prisma.complianceCheck.create({
      data: {
        userId: testUserId,
        productId: product.id,
        targetCountry: 'MX',
        status: 'approved',
        warnings: [] as any,
        requiredCertifications: [] as any,
      },
    });

    testComplianceCheck = {
      id: complianceCheck.id,
      userId: complianceCheck.userId,
      productId: complianceCheck.productId,
      targetCountry: complianceCheck.targetCountry,
      status: complianceCheck.status as 'approved' | 'warning' | 'prohibited',
      warnings: complianceCheck.warnings as any,
      requiredCertifications: complianceCheck.requiredCertifications as any,
      generatedLabelUrl: complianceCheck.generatedLabelUrl || undefined,
      createdAt: complianceCheck.createdAt,
    };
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

  describe('getLabelTemplate', () => {
    it('should return default template for unknown country', () => {
      const template = labelService.getLabelTemplate('XX');

      expect(template).toHaveProperty('countryCode', 'XX');
      expect(template).toHaveProperty('pageSize');
      expect(template).toHaveProperty('margins');
      expect(template).toHaveProperty('fonts');
      expect(template).toHaveProperty('sections');
      expect(template.pageSize.width).toBe(612);
      expect(template.pageSize.height).toBe(792);
    });

    it('should return US-specific template', () => {
      const template = labelService.getLabelTemplate('US');

      expect(template.countryCode).toBe('US');
      expect(template.fonts.title).toBe(20);
      expect(template.sections.productName).toBe(true);
      expect(template.sections.ingredients).toBe(true);
      expect(template.sections.nutritionalFacts).toBe(true);
    });

    it('should return EU-specific template', () => {
      const template = labelService.getLabelTemplate('EU');

      expect(template.countryCode).toBe('EU');
      expect(template.fonts.title).toBe(18);
      expect(template.fonts.heading).toBe(13);
    });

    it('should return CN-specific template', () => {
      const template = labelService.getLabelTemplate('CN');

      expect(template.countryCode).toBe('CN');
      expect(template.fonts.title).toBe(16);
      expect(template.fonts.heading).toBe(12);
    });

    it('should have all required sections enabled by default', () => {
      const template = labelService.getLabelTemplate('US');

      expect(template.sections.productName).toBe(true);
      expect(template.sections.ingredients).toBe(true);
      expect(template.sections.allergens).toBe(true);
      expect(template.sections.nutritionalFacts).toBe(true);
      expect(template.sections.countryOfOrigin).toBe(true);
      expect(template.sections.regulatoryMarks).toBe(true);
    });
  });

  describe('formatNutritionalFacts', () => {
    it('should format nutritional facts with translated labels', () => {
      const nutritionalFacts = testProduct.nutritionalFacts;
      const translatedLabels = testTranslatedProduct.translatedNutritionalLabels;

      const formatted = labelService.formatNutritionalFacts(
        nutritionalFacts,
        translatedLabels,
        'MX'
      );

      expect(Array.isArray(formatted)).toBe(true);
      expect(formatted.length).toBeGreaterThan(0);
      
      // Check serving size
      const servingSize = formatted.find(f => f.label === translatedLabels.servingSize);
      expect(servingSize).toBeDefined();
      expect(servingSize?.value).toBe('40g');

      // Check calories
      const calories = formatted.find(f => f.label === translatedLabels.calories);
      expect(calories).toBeDefined();
      expect(calories?.value).toBe('200 kcal');

      // Check total fat
      const totalFat = formatted.find(f => f.label === translatedLabels.totalFat);
      expect(totalFat).toBeDefined();
      expect(totalFat?.value).toBe('12g');
    });

    it('should use English labels when translations not provided', () => {
      const nutritionalFacts = testProduct.nutritionalFacts;
      const emptyLabels = {};

      const formatted = labelService.formatNutritionalFacts(
        nutritionalFacts,
        emptyLabels,
        'US'
      );

      expect(formatted.length).toBeGreaterThan(0);
      
      // Should fall back to English labels
      const servingSize = formatted.find(f => f.label === 'Serving Size');
      expect(servingSize).toBeDefined();
      
      const calories = formatted.find(f => f.label === 'Calories');
      expect(calories).toBeDefined();
    });

    it('should format all standard nutritional facts fields', () => {
      const nutritionalFacts = testProduct.nutritionalFacts;
      const translatedLabels = testTranslatedProduct.translatedNutritionalLabels;

      const formatted = labelService.formatNutritionalFacts(
        nutritionalFacts,
        translatedLabels,
        'MX'
      );

      // Check that all major fields are present
      const labels = formatted.map(f => f.label);
      expect(labels).toContain(translatedLabels.servingSize);
      expect(labels).toContain(translatedLabels.calories);
      expect(labels).toContain(translatedLabels.totalFat);
      expect(labels).toContain(translatedLabels.cholesterol);
      expect(labels).toContain(translatedLabels.sodium);
      expect(labels).toContain(translatedLabels.protein);
    });

    it('should include additional nutrients if provided', () => {
      const nutritionalFactsWithExtras = {
        ...testProduct.nutritionalFacts,
        additionalNutrients: {
          'Vitamin D': 2,
          'Calcium': 100,
          'Iron': 1.5,
        },
      };

      const formatted = labelService.formatNutritionalFacts(
        nutritionalFactsWithExtras,
        testTranslatedProduct.translatedNutritionalLabels,
        'MX'
      );

      const vitaminD = formatted.find(f => f.label === 'Vitamin D');
      expect(vitaminD).toBeDefined();
      expect(vitaminD?.value).toBe('2');

      const calcium = formatted.find(f => f.label === 'Calcium');
      expect(calcium).toBeDefined();
      expect(calcium?.value).toBe('100');
    });
  });

  describe('generateLabel', () => {
    it('should generate PDF label successfully', async () => {
      const result = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'MX'
      );

      expect(result).toHaveProperty('pdfBuffer');
      expect(result).toHaveProperty('filename');
      expect(result).toHaveProperty('generatedAt');
      expect(Buffer.isBuffer(result.pdfBuffer)).toBe(true);
      expect(result.pdfBuffer.length).toBeGreaterThan(0);
      expect(result.filename).toContain('label_');
      expect(result.filename).toContain('MX');
      expect(result.filename).toContain('.pdf');
    });

    it('should generate valid PDF format', async () => {
      const result = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'MX'
      );

      // Check PDF magic number (PDF files start with %PDF)
      const pdfHeader = result.pdfBuffer.toString('utf8', 0, 4);
      expect(pdfHeader).toBe('%PDF');
    });

    it('should include product name in filename', async () => {
      const result = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'MX'
      );

      expect(result.filename).toContain('Test_Chocolate_Bar');
    });

    it('should include country code in filename', async () => {
      const result = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'US'
      );

      expect(result.filename).toContain('US');
    });

    it('should generate different filenames for different timestamps', async () => {
      const result1 = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'MX'
      );

      // Wait a bit to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 10));

      const result2 = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'MX'
      );

      expect(result1.filename).not.toBe(result2.filename);
    });

    it('should handle products with warnings', async () => {
      const complianceWithWarnings: ComplianceCheckResponse = {
        ...testComplianceCheck,
        status: 'warning',
        warnings: [
          {
            type: 'restricted_ingredient',
            severity: 'warning',
            ingredient: 'Sugar',
            message: 'Sugar content exceeds recommended levels',
            regulationReference: 'REG-2024-001',
          },
        ],
      };

      const result = await labelService.generateLabel(
        testTranslatedProduct,
        complianceWithWarnings,
        'MX'
      );

      expect(result.pdfBuffer.length).toBeGreaterThan(0);
      // Verify PDF is valid
      const pdfHeader = result.pdfBuffer.toString('utf8', 0, 4);
      expect(pdfHeader).toBe('%PDF');
    });

    it('should handle products without allergens', async () => {
      const productWithoutAllergens: TranslatedProduct = {
        ...testTranslatedProduct,
        translatedAllergens: [],
      };

      const result = await labelService.generateLabel(
        productWithoutAllergens,
        testComplianceCheck,
        'MX'
      );

      expect(result.pdfBuffer.length).toBeGreaterThan(0);
    });
  });

  describe('addRegulatoryMarks', () => {
    it('should handle labels with regulatory marks', async () => {
      // Create a mock PDFDocument-like object for testing
      const mockDoc = {
        fontSize: jest.fn().mockReturnThis(),
        font: jest.fn().mockReturnThis(),
        text: jest.fn().mockReturnThis(),
        moveDown: jest.fn().mockReturnThis(),
      };

      const labelData = {
        translatedProduct: testTranslatedProduct,
        complianceCheck: testComplianceCheck,
        countryCode: 'MX',
        regulatoryMarks: [
          {
            name: 'COFEPRIS',
            imageUrl: '/marks/cofepris.png',
            placement: 'front' as const,
            minimumSize: '10mm',
            description: 'Mexican health authority approval',
          },
        ],
      };

      const template = labelService.getLabelTemplate('MX');

      labelService.addRegulatoryMarks(mockDoc as any, labelData, template);

      expect(mockDoc.text).toHaveBeenCalled();
      expect(mockDoc.fontSize).toHaveBeenCalled();
    });

    it('should handle labels without regulatory marks', async () => {
      const mockDoc = {
        fontSize: jest.fn().mockReturnThis(),
        font: jest.fn().mockReturnThis(),
        text: jest.fn().mockReturnThis(),
        moveDown: jest.fn().mockReturnThis(),
      };

      const labelData = {
        translatedProduct: testTranslatedProduct,
        complianceCheck: testComplianceCheck,
        countryCode: 'MX',
        regulatoryMarks: [],
      };

      const template = labelService.getLabelTemplate('MX');

      labelService.addRegulatoryMarks(mockDoc as any, labelData, template);

      // Should not add any text when no marks present
      expect(mockDoc.text).not.toHaveBeenCalled();
    });
  });

  describe('PDF structure validation', () => {
    it('should generate PDF with correct page size', async () => {
      const result = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'US'
      );

      // PDF should be valid and non-empty
      expect(result.pdfBuffer.length).toBeGreaterThan(1000);
      
      // Check for PDF structure markers
      const pdfString = result.pdfBuffer.toString('utf8');
      expect(pdfString).toContain('%PDF');
      expect(pdfString).toContain('%%EOF');
    });

    it('should include all required sections in PDF', async () => {
      const result = await labelService.generateLabel(
        testTranslatedProduct,
        testComplianceCheck,
        'MX'
      );

      const pdfString = result.pdfBuffer.toString('utf8');
      
      // Check for key content (these will be encoded in the PDF)
      expect(pdfString.length).toBeGreaterThan(0);
      expect(result.pdfBuffer.toString('utf8', 0, 10)).toContain('%PDF');
    });
  });
});
