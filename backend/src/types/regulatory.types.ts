export interface BannedIngredient {
  name: string;
  alternativeNames: string[];
  casNumber?: string;
  regulationReference: string;
  reason: string;
}

export interface RestrictedIngredient {
  name: string;
  maxPercentage?: number;
  requiresCertification: boolean;
  certificationDetails?: string;
  regulationReference: string;
}

export interface LabelingRequirement {
  type: 'font_size' | 'language' | 'allergen_display' | 'nutritional_format' | 'origin_statement';
  specification: string;
  mandatory: boolean;
}

export interface RegulatoryMark {
  name: string;
  imageUrl: string;
  placement: 'front' | 'back' | 'any';
  minimumSize: string;
  description: string;
}

export interface CountryRegulation {
  id: string;
  countryCode: string;
  countryName: string;
  requiredLanguages: string[];
  bannedIngredients: BannedIngredient[];
  restrictedIngredients: RestrictedIngredient[];
  labelingRequirements: LabelingRequirement[];
  requiredMarks: RegulatoryMark[];
  lastUpdated: Date;
}

export interface CountrySummary {
  countryCode: string;
  countryName: string;
}
