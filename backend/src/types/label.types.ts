import { TranslatedProduct } from './translation.types';
import { ComplianceCheckResponse } from './compliance.types';

export interface LabelGenerationRequest {
  complianceCheckId: string;
}

export interface LabelGenerationResult {
  pdfBuffer: Buffer;
  filename: string;
  generatedAt: Date;
}

export interface LabelTemplate {
  countryCode: string;
  pageSize: {
    width: number;
    height: number;
  };
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  fonts: {
    title: number;
    heading: number;
    body: number;
    small: number;
  };
  sections: {
    productName: boolean;
    ingredients: boolean;
    allergens: boolean;
    nutritionalFacts: boolean;
    countryOfOrigin: boolean;
    regulatoryMarks: boolean;
  };
}

export interface RegulatoryMark {
  name: string;
  imageUrl: string;
  placement: 'front' | 'back' | 'any';
  minimumSize: string;
  description: string;
}

export interface LabelData {
  translatedProduct: TranslatedProduct;
  complianceCheck: ComplianceCheckResponse;
  countryCode: string;
  regulatoryMarks: RegulatoryMark[];
}
