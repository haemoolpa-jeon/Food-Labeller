import { ProductResponse } from './product.types';

export interface TranslatedProduct {
  originalProduct: ProductResponse;
  targetLanguage: string;
  translatedName: string;
  translatedIngredients: string[];
  translatedAllergens: string[];
  translatedNutritionalLabels: Record<string, string>;
  translationDate: Date;
}

export interface TranslationRequest {
  productId: string;
  targetCountry: string;
}

export interface TranslationCacheEntry {
  translatedProduct: TranslatedProduct;
  cachedAt: Date;
}
