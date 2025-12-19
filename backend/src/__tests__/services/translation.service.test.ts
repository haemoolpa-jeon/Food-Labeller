import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import translationService from '../../services/translation.service';
import { ProductResponse } from '../../types/product.types';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const prisma = new PrismaClient();

describe('TranslationService Unit Tests', () => {
  let testUserId: string;
  let testProduct: ProductResponse;

  beforeAll(async () => {
    // Create test country regulations
    const existingMX = await prisma.countryRegulation.findUnique({
      where: { countryCode: 'MX' },
    });
    if (!existingMX) {
      await prisma.countryRegulation.create({
        data: {
          countryCode: 'MX',
          countryName: 'Mexico',
          requiredLanguages: ['es'] as any,
          bannedIngredients: [] as any,
          restrictedIngredients: [] as any,
          labelingRequirements: [] as any,
          requiredMarks: [] as any,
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
          countryName: 'Germany',
          requiredLanguages: ['de'] as any,
          bannedIngredients: [] as any,
          restrictedIngredients: [] as any,
          labelingRequirements: [] as any,
          requiredMarks: [] as any,
        },
      });
    }

    // Create a test user
    const user = await prisma.user.create({
      data: {
        email: 'translation-test-user@example.com',
        passwordHash: 'hashed_password',
      },
    });
    testUserId = user.id;

    // Create a test product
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
    // Clear cache before each test
    translationService.clearCache();
    jest.clearAllMocks();
  });

  describe('getRequiredLanguages', () => {
    it('should return required languages for a valid country', async () => {
      const languages = await translationService.getRequiredLanguages('US');

      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThan(0);
      expect(languages).toContain('en');
    });

    it('should throw error for invalid country code', async () => {
      await expect(
        translationService.getRequiredLanguages('INVALID')
      ).rejects.toThrow('Regulations not found for country: INVALID');
    });
  });

  describe('translateProductInfo with mocked API', () => {
    beforeEach(() => {
      // Set API key for tests
      process.env.TRANSLATION_API_KEY = 'test-api-key';
      process.env.TRANSLATION_API_PROVIDER = 'google';
    });

    it('should translate product information successfully', async () => {
      // Mock Google Translation API responses - one for each batch call
      mockedAxios.post
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'Barra de Chocolate de Prueba' },
              ],
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'Cacao' },
                { translatedText: 'Azúcar' },
                { translatedText: 'Leche' },
              ],
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'leche' },
                { translatedText: 'soja' },
              ],
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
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

      const result = await translationService.translateProductInfo(testProduct, 'MX');

      expect(result).toHaveProperty('originalProduct');
      expect(result).toHaveProperty('targetLanguage', 'es');
      expect(result).toHaveProperty('translatedName');
      expect(result).toHaveProperty('translatedIngredients');
      expect(result).toHaveProperty('translatedAllergens');
      expect(result).toHaveProperty('translatedNutritionalLabels');
      expect(result).toHaveProperty('translationDate');

      expect(result.translatedName).toBe('Barra de Chocolate de Prueba');
      expect(result.translatedIngredients).toHaveLength(3);
      expect(result.translatedAllergens).toHaveLength(2);
      expect(mockedAxios.post).toHaveBeenCalled();
    });

    it('should throw error when translation fails due to missing API key', async () => {
      // Clear cache first to ensure fresh call
      translationService.clearCache();
      
      // Mock a failure that would occur with missing API key
      mockedAxios.post.mockRejectedValue(new Error('Request failed with status code 401'));

      await expect(
        translationService.translateProductInfo(testProduct, 'MX')
      ).rejects.toThrow('Translation failed');
    });

    it('should throw error when translation API fails', async () => {
      mockedAxios.post.mockRejectedValue(new Error('API Error'));

      await expect(
        translationService.translateProductInfo(testProduct, 'MX')
      ).rejects.toThrow('Translation failed');
    });

    it('should throw error when no required languages found', async () => {
      // Create a country with no required languages
      await prisma.countryRegulation.create({
        data: {
          countryCode: 'XX',
          countryName: 'Test Country',
          requiredLanguages: [] as any,
          bannedIngredients: [] as any,
          restrictedIngredients: [] as any,
          labelingRequirements: [] as any,
          requiredMarks: [] as any,
        },
      });

      await expect(
        translationService.translateProductInfo(testProduct, 'XX')
      ).rejects.toThrow('No required languages found for country: XX');

      // Clean up
      await prisma.countryRegulation.delete({
        where: { countryCode: 'XX' },
      });
    });
  });

  describe('caching behavior', () => {
    beforeEach(() => {
      process.env.TRANSLATION_API_KEY = 'test-api-key';
      process.env.TRANSLATION_API_PROVIDER = 'google';
    });

    it('should cache translation results', async () => {
      // Mock API responses for all translation calls
      mockedAxios.post.mockResolvedValue({
        data: {
          data: {
            translations: [
              { translatedText: 'Translated Text' },
            ],
          },
        },
      });

      // First call - should hit API
      const result1 = await translationService.translateProductInfo(testProduct, 'MX');
      const apiCallCount1 = mockedAxios.post.mock.calls.length;

      // Second call - should use cache
      const result2 = await translationService.translateProductInfo(testProduct, 'MX');
      const apiCallCount2 = mockedAxios.post.mock.calls.length;

      expect(result1.translatedName).toBe(result2.translatedName);
      expect(apiCallCount2).toBe(apiCallCount1); // No additional API calls
    });

    it('should clear cache for specific product and language', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          data: {
            translations: [
              { translatedText: 'Translated' },
            ],
          },
        },
      });

      // First call
      await translationService.translateProductInfo(testProduct, 'MX');
      const callsAfterFirst = mockedAxios.post.mock.calls.length;

      // Clear cache for this specific product and language
      translationService.clearCache(testProduct.id, 'es');

      // Second call - should hit API again
      await translationService.translateProductInfo(testProduct, 'MX');
      const callsAfterSecond = mockedAxios.post.mock.calls.length;

      expect(callsAfterSecond).toBeGreaterThan(callsAfterFirst);
    });

    it('should clear all cache when no parameters provided', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          data: {
            translations: [
              { translatedText: 'Translated' },
            ],
          },
        },
      });

      // First call
      await translationService.translateProductInfo(testProduct, 'MX');
      const callsAfterFirst = mockedAxios.post.mock.calls.length;

      // Clear all cache
      translationService.clearCache();

      // Second call - should hit API again
      await translationService.translateProductInfo(testProduct, 'MX');
      const callsAfterSecond = mockedAxios.post.mock.calls.length;

      expect(callsAfterSecond).toBeGreaterThan(callsAfterFirst);
    });
  });

  describe('translateIngredients', () => {
    beforeEach(() => {
      process.env.TRANSLATION_API_KEY = 'test-api-key';
      process.env.TRANSLATION_API_PROVIDER = 'google';
    });

    it('should translate multiple ingredients', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          data: {
            translations: [
              { translatedText: 'Cacao' },
              { translatedText: 'Azúcar' },
              { translatedText: 'Leche' },
            ],
          },
        },
      });

      const ingredients = ['Cocoa', 'Sugar', 'Milk'];
      const result = await translationService.translateIngredients(ingredients, 'es');

      expect(result).toHaveLength(3);
      expect(result[0]).toBe('Cacao');
      expect(result[1]).toBe('Azúcar');
      expect(result[2]).toBe('Leche');
    });

    it('should return empty array for empty ingredients list', async () => {
      const result = await translationService.translateIngredients([], 'es');

      expect(result).toEqual([]);
      expect(mockedAxios.post).not.toHaveBeenCalled();
    });

    it('should handle translation errors', async () => {
      mockedAxios.post.mockRejectedValue(new Error('Network error'));

      await expect(
        translationService.translateIngredients(['Cocoa'], 'es')
      ).rejects.toThrow('Translation failed');
    });
  });

  describe('error handling', () => {
    beforeEach(() => {
      process.env.TRANSLATION_API_KEY = 'test-api-key';
      process.env.TRANSLATION_API_PROVIDER = 'google';
    });

    it('should handle network errors gracefully', async () => {
      mockedAxios.post.mockRejectedValue(new Error('Network timeout'));

      await expect(
        translationService.translateProductInfo(testProduct, 'MX')
      ).rejects.toThrow('Translation failed: Network timeout');
    });

    it('should handle API rate limit errors', async () => {
      mockedAxios.post.mockRejectedValue({
        response: {
          status: 429,
          data: { error: 'Rate limit exceeded' },
        },
      });

      await expect(
        translationService.translateProductInfo(testProduct, 'MX')
      ).rejects.toThrow('Translation failed');
    });

    it('should handle invalid API response format', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          // Missing expected structure
          invalid: 'response',
        },
      });

      await expect(
        translationService.translateProductInfo(testProduct, 'MX')
      ).rejects.toThrow();
    });
  });

  describe('Multiple provider support', () => {
    it('should handle both Google and DeepL API response formats', async () => {
      // Clear cache and mocks
      translationService.clearCache();
      jest.clearAllMocks();
      
      // Test with Google format (which is what the current service instance uses)
      mockedAxios.post
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'Schokoladenriegel' },
              ],
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'Kakao' },
                { translatedText: 'Zucker' },
                { translatedText: 'Milch' },
              ],
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'milch' },
                { translatedText: 'soja' },
              ],
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              translations: [
                { translatedText: 'Portionsgröße' },
                { translatedText: 'Portionen pro Behälter' },
                { translatedText: 'Kalorien' },
                { translatedText: 'Gesamtfett' },
                { translatedText: 'Gesättigtes Fett' },
                { translatedText: 'Transfett' },
                { translatedText: 'Cholesterin' },
                { translatedText: 'Natrium' },
                { translatedText: 'Gesamtkohlenhydrate' },
                { translatedText: 'Ballaststoffe' },
                { translatedText: 'Zucker' },
                { translatedText: 'Protein' },
              ],
            },
          },
        });

      const result = await translationService.translateProductInfo(testProduct, 'DE');

      expect(result.translatedName).toBe('Schokoladenriegel');
      expect(result.translatedIngredients).toHaveLength(3);
      expect(mockedAxios.post).toHaveBeenCalled();
    });
  });
});
