import axios from 'axios';
import NodeCache from 'node-cache';
import { ProductResponse } from '../types/product.types';
import { TranslatedProduct } from '../types/translation.types';
import regulatoryService from './regulatory.service';

// Cache with 7-day TTL (604800 seconds)
const translationCache = new NodeCache({ stdTTL: 604800, checkperiod: 3600 });

class TranslationService {
  private apiKey: string;
  private provider: 'google' | 'deepl';

  constructor() {
    this.apiKey = process.env.TRANSLATION_API_KEY || '';
    this.provider = (process.env.TRANSLATION_API_PROVIDER as 'google' | 'deepl') || 'google';
    
    if (!this.apiKey) {
      console.warn('Translation API key not configured. Translation features will not work.');
    }
  }

  /**
   * Get required languages for a target country
   */
  async getRequiredLanguages(countryCode: string): Promise<string[]> {
    const regulation = await regulatoryService.getCountryRegulation(countryCode);
    
    if (!regulation) {
      throw new Error(`Regulations not found for country: ${countryCode}`);
    }

    return regulation.requiredLanguages;
  }

  /**
   * Translate product information for a target country
   */
  async translateProductInfo(
    product: ProductResponse,
    targetCountry: string
  ): Promise<TranslatedProduct> {
    // Get required languages for the target country
    const requiredLanguages = await this.getRequiredLanguages(targetCountry);
    
    if (requiredLanguages.length === 0) {
      throw new Error(`No required languages found for country: ${targetCountry}`);
    }

    // Use the first required language (primary language)
    const targetLanguage = requiredLanguages[0];

    // Check cache first
    const cacheKey = `translation_${product.id}_${targetLanguage}`;
    const cached = translationCache.get<TranslatedProduct>(cacheKey);
    if (cached) {
      return cached;
    }

    // Translate product name
    const translatedName = await this.translateText(product.name, targetLanguage);

    // Translate ingredients
    const translatedIngredients = await this.translateIngredients(
      product.ingredients.map(ing => ing.name),
      targetLanguage
    );

    // Translate allergens
    const translatedAllergens = await this.translateTexts(
      product.allergens,
      targetLanguage
    );

    // Translate nutritional fact labels
    const translatedNutritionalLabels = await this.translateNutritionalLabels(
      targetLanguage
    );

    const translatedProduct: TranslatedProduct = {
      originalProduct: product,
      targetLanguage,
      translatedName,
      translatedIngredients,
      translatedAllergens,
      translatedNutritionalLabels,
      translationDate: new Date(),
    };

    // Store in cache
    translationCache.set(cacheKey, translatedProduct);

    return translatedProduct;
  }

  /**
   * Translate ingredients with food terminology handling
   */
  async translateIngredients(
    ingredients: string[],
    targetLanguage: string
  ): Promise<string[]> {
    if (ingredients.length === 0) {
      return [];
    }

    // Translate all ingredients
    const translations = await this.translateTexts(ingredients, targetLanguage);
    
    return translations;
  }

  /**
   * Translate a single text
   */
  private async translateText(text: string, targetLanguage: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Translation API key not configured');
    }

    try {
      if (this.provider === 'google') {
        return await this.translateWithGoogle(text, targetLanguage);
      } else {
        return await this.translateWithDeepL(text, targetLanguage);
      }
    } catch (error) {
      console.error('Translation error:', error);
      throw new Error(`Translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Translate multiple texts
   */
  private async translateTexts(
    texts: string[],
    targetLanguage: string
  ): Promise<string[]> {
    if (texts.length === 0) {
      return [];
    }

    if (!this.apiKey) {
      throw new Error('Translation API key not configured');
    }

    try {
      if (this.provider === 'google') {
        return await this.translateBatchWithGoogle(texts, targetLanguage);
      } else {
        return await this.translateBatchWithDeepL(texts, targetLanguage);
      }
    } catch (error) {
      console.error('Translation error:', error);
      throw new Error(`Translation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Translate using Google Cloud Translation API
   */
  private async translateWithGoogle(
    text: string,
    targetLanguage: string
  ): Promise<string> {
    const url = 'https://translation.googleapis.com/language/translate/v2';
    
    const response = await axios.post(url, null, {
      params: {
        q: text,
        target: targetLanguage,
        key: this.apiKey,
      },
    });

    return response.data.data.translations[0].translatedText;
  }

  /**
   * Translate batch using Google Cloud Translation API
   */
  private async translateBatchWithGoogle(
    texts: string[],
    targetLanguage: string
  ): Promise<string[]> {
    const url = 'https://translation.googleapis.com/language/translate/v2';
    
    const response = await axios.post(url, null, {
      params: {
        q: texts,
        target: targetLanguage,
        key: this.apiKey,
      },
    });

    return response.data.data.translations.map(
      (t: { translatedText: string }) => t.translatedText
    );
  }

  /**
   * Translate using DeepL API
   */
  private async translateWithDeepL(
    text: string,
    targetLanguage: string
  ): Promise<string> {
    const url = 'https://api-free.deepl.com/v2/translate';
    
    const response = await axios.post(
      url,
      new URLSearchParams({
        text,
        target_lang: targetLanguage.toUpperCase(),
        auth_key: this.apiKey,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return response.data.translations[0].text;
  }

  /**
   * Translate batch using DeepL API
   */
  private async translateBatchWithDeepL(
    texts: string[],
    targetLanguage: string
  ): Promise<string[]> {
    const url = 'https://api-free.deepl.com/v2/translate';
    
    const params = new URLSearchParams({
      target_lang: targetLanguage.toUpperCase(),
      auth_key: this.apiKey,
    });

    texts.forEach(text => {
      params.append('text', text);
    });

    const response = await axios.post(url, params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    return response.data.translations.map((t: { text: string }) => t.text);
  }

  /**
   * Translate nutritional fact labels
   */
  private async translateNutritionalLabels(
    targetLanguage: string
  ): Promise<Record<string, string>> {
    const labels = [
      'Serving Size',
      'Servings Per Container',
      'Calories',
      'Total Fat',
      'Saturated Fat',
      'Trans Fat',
      'Cholesterol',
      'Sodium',
      'Total Carbohydrate',
      'Dietary Fiber',
      'Sugars',
      'Protein',
    ];

    const translations = await this.translateTexts(labels, targetLanguage);

    const translatedLabels: Record<string, string> = {};
    labels.forEach((label, index) => {
      // Convert to camelCase key
      const key = label.replace(/\s+/g, '');
      const camelCaseKey = key.charAt(0).toLowerCase() + key.slice(1);
      translatedLabels[camelCaseKey] = translations[index];
    });

    return translatedLabels;
  }

  /**
   * Clear translation cache
   */
  clearCache(productId?: string, language?: string): void {
    if (productId && language) {
      translationCache.del(`translation_${productId}_${language}`);
    } else {
      translationCache.flushAll();
    }
  }
}

export default new TranslationService();
