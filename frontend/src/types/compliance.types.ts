export interface Country {
  code: string;
  name: string;
}

export interface ComplianceWarning {
  type: 'banned_ingredient' | 'restricted_ingredient' | 'missing_certification' | 'labeling_requirement';
  severity: 'error' | 'warning' | 'info';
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

export interface ComplianceCheck {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  targetCountry: string;
  status: 'approved' | 'warning' | 'prohibited';
  warnings: ComplianceWarning[];
  requiredCertifications: Certification[];
  generatedLabelUrl?: string;
  createdAt: string;
}

export interface ComplianceCheckRequest {
  productId: string;
  targetCountry: string;
}

export interface ComplianceResult {
  complianceCheck: ComplianceCheck;
}
