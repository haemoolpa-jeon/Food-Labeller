import { ProductResponse } from './product.types';

export type ComplianceStatus = 'approved' | 'warning' | 'prohibited';

export type WarningType = 
  | 'banned_ingredient' 
  | 'restricted_ingredient' 
  | 'missing_certification' 
  | 'labeling_requirement';

export type WarningSeverity = 'error' | 'warning' | 'info';

export interface ComplianceWarning {
  type: WarningType;
  severity: WarningSeverity;
  ingredient?: string;
  message: string;
  regulationReference: string;
}

export interface Certification {
  name: string;
  description: string;
  issuingAuthority: string;
  required: boolean;
}

export interface IngredientStatus {
  ingredient: string;
  isBanned: boolean;
  isRestricted: boolean;
  warnings: ComplianceWarning[];
}

export interface ComplianceResult {
  status: ComplianceStatus;
  warnings: ComplianceWarning[];
  requiredCertifications: Certification[];
  checkedAt: Date;
}

export interface ComplianceCheckInput {
  productId: string;
  targetCountry: string;
}

export interface ComplianceCheckResponse {
  id: string;
  userId: string;
  productId: string;
  targetCountry: string;
  status: ComplianceStatus;
  warnings: ComplianceWarning[];
  requiredCertifications: Certification[];
  generatedLabelUrl?: string;
  createdAt: Date;
}

export interface ComplianceCheckWithProduct extends ComplianceCheckResponse {
  product: ProductResponse;
}
