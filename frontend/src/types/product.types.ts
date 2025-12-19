export interface Ingredient {
  name: string;
  percentage?: number;
  casNumber?: string;
}

export interface NutritionalFacts {
  servingSize: string;
  servingsPerContainer: number;
  calories: number;
  totalFat: number;
  saturatedFat: number;
  transFat: number;
  cholesterol: number;
  sodium: number;
  totalCarbohydrate: number;
  dietaryFiber: number;
  sugars: number;
  protein: number;
  additionalNutrients?: Record<string, number>;
}

export interface Product {
  id: string;
  userId: string;
  name: string;
  ingredients: Ingredient[];
  allergens: string[];
  nutritionalFacts: NutritionalFacts;
  countryOfOrigin: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductInput {
  name: string;
  ingredients: Ingredient[];
  allergens: string[];
  nutritionalFacts: NutritionalFacts;
  countryOfOrigin: string;
}
