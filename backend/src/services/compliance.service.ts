import { PrismaClient } from '@prisma/client';
import {
  ComplianceResult,
  ComplianceStatus,
  ComplianceWarning,
  Certification,
  IngredientStatus,
  ComplianceCheckResponse,
  ComplianceCheckWithProduct,
} from '../types/compliance.types';
import { ProductResponse, Ingredient } from '../types/product.types';
import regulatoryService from './regulatory.service';

const prisma = new PrismaClient();

class ComplianceService {
  /**
   * Validate a product against target country regulations
   * Orchestrates all compliance checks and returns comprehensive result
   */
  async validateProduct(
    product: ProductResponse,
    targetCountry: string
  ): Promise<ComplianceResult> {
    const warnings: ComplianceWarning[] = [];
    
    // Get country regulations
    const regulation = await regulatoryService.getCountryRegulation(targetCountry);
    
    if (!regulation) {
      throw new Error(`Regulations not found for country: ${targetCountry}`);
    }

    // Check each ingredient
    for (const ingredient of product.ingredients) {
      const ingredientStatus = await this.checkIngredient(
        ingredient,
        targetCountry,
        regulation.bannedIngredients,
        regulation.restrictedIngredients
      );
      
      warnings.push(...ingredientStatus.warnings);
    }

    // Get required certifications
    const requiredCertifications = await this.getRequiredCertifications(
      product,
      targetCountry,
      regulation
    );

    // Calculate overall compliance status
    const status = this.calculateComplianceStatus(warnings);

    return {
      status,
      warnings,
      requiredCertifications,
      checkedAt: new Date(),
    };
  }

  /**
   * Check a single ingredient against country regulations
   */
  async checkIngredient(
    ingredient: Ingredient,
    targetCountry: string,
    bannedIngredients: any[],
    restrictedIngredients: any[]
  ): Promise<IngredientStatus> {
    const warnings: ComplianceWarning[] = [];
    let isBanned = false;
    let isRestricted = false;

    // Normalize ingredient name for comparison
    const ingredientNameLower = ingredient.name.toLowerCase().trim();

    // Check if ingredient is banned
    for (const banned of bannedIngredients) {
      const bannedNameLower = banned.name.toLowerCase().trim();
      const alternativeNamesLower = (banned.alternativeNames || []).map((n: string) => 
        n.toLowerCase().trim()
      );

      // Check by name, alternative names, or CAS number
      const matchesByName = 
        ingredientNameLower === bannedNameLower ||
        alternativeNamesLower.includes(ingredientNameLower);
      
      const matchesByCAS = 
        ingredient.casNumber && 
        banned.casNumber && 
        ingredient.casNumber === banned.casNumber;

      if (matchesByName || matchesByCAS) {
        isBanned = true;
        warnings.push({
          type: 'banned_ingredient',
          severity: 'error',
          ingredient: ingredient.name,
          message: `Ingredient "${ingredient.name}" is banned in ${targetCountry}. Reason: ${banned.reason}`,
          regulationReference: banned.regulationReference,
        });
        break;
      }
    }

    // Check if ingredient is restricted (only if not banned)
    if (!isBanned) {
      for (const restricted of restrictedIngredients) {
        const restrictedNameLower = restricted.name.toLowerCase().trim();
        
        const matchesByName = ingredientNameLower === restrictedNameLower;
        const matchesByCAS = 
          ingredient.casNumber && 
          restricted.casNumber && 
          ingredient.casNumber === restricted.casNumber;

        if (matchesByName || matchesByCAS) {
          isRestricted = true;

          // Check percentage restriction
          if (restricted.maxPercentage !== undefined && restricted.maxPercentage !== null) {
            if (ingredient.percentage === undefined) {
              warnings.push({
                type: 'restricted_ingredient',
                severity: 'warning',
                ingredient: ingredient.name,
                message: `Ingredient "${ingredient.name}" is restricted in ${targetCountry} to maximum ${restricted.maxPercentage}%. Please specify the percentage.`,
                regulationReference: restricted.regulationReference,
              });
            } else if (ingredient.percentage > restricted.maxPercentage) {
              warnings.push({
                type: 'restricted_ingredient',
                severity: 'error',
                ingredient: ingredient.name,
                message: `Ingredient "${ingredient.name}" exceeds maximum allowed percentage (${restricted.maxPercentage}%) in ${targetCountry}. Current: ${ingredient.percentage}%`,
                regulationReference: restricted.regulationReference,
              });
            } else {
              warnings.push({
                type: 'restricted_ingredient',
                severity: 'info',
                ingredient: ingredient.name,
                message: `Ingredient "${ingredient.name}" is restricted but within allowed limits (max ${restricted.maxPercentage}%).`,
                regulationReference: restricted.regulationReference,
              });
            }
          }

          // Check certification requirement
          if (restricted.requiresCertification) {
            warnings.push({
              type: 'missing_certification',
              severity: 'warning',
              ingredient: ingredient.name,
              message: `Ingredient "${ingredient.name}" requires certification in ${targetCountry}. ${restricted.certificationDetails || 'Please obtain required certification.'}`,
              regulationReference: restricted.regulationReference,
            });
          }
          
          break;
        }
      }
    }

    return {
      ingredient: ingredient.name,
      isBanned,
      isRestricted,
      warnings,
    };
  }

  /**
   * Get required certifications based on product and country
   */
  async getRequiredCertifications(
    product: ProductResponse,
    targetCountry: string,
    regulation: any
  ): Promise<Certification[]> {
    const certifications: Certification[] = [];

    // Add general food safety certifications based on country
    const generalCerts = this.getGeneralCertifications(targetCountry);
    certifications.push(...generalCerts);

    // Add certifications based on restricted ingredients
    for (const ingredient of product.ingredients) {
      for (const restricted of regulation.restrictedIngredients) {
        const ingredientNameLower = ingredient.name.toLowerCase().trim();
        const restrictedNameLower = restricted.name.toLowerCase().trim();

        if (ingredientNameLower === restrictedNameLower && restricted.requiresCertification) {
          certifications.push({
            name: `${ingredient.name} Certification`,
            description: restricted.certificationDetails || `Certification required for ${ingredient.name}`,
            issuingAuthority: `${regulation.countryName} Food Safety Authority`,
            required: true,
          });
        }
      }
    }

    // Add certifications based on product type (organic, allergen-free, etc.)
    if (product.allergens && product.allergens.length > 0) {
      certifications.push({
        name: 'Allergen Declaration Certificate',
        description: 'Certificate confirming accurate allergen labeling',
        issuingAuthority: `${regulation.countryName} Food Safety Authority`,
        required: false,
      });
    }

    return certifications;
  }

  /**
   * Get general certifications required for a country
   */
  private getGeneralCertifications(targetCountry: string): Certification[] {
    // This is a simplified implementation
    // In a real system, this would be stored in the database
    const certMap: Record<string, Certification[]> = {
      US: [
        {
          name: 'FDA Registration',
          description: 'Food facility registration with FDA',
          issuingAuthority: 'U.S. Food and Drug Administration',
          required: true,
        },
      ],
      EU: [
        {
          name: 'EU Health Certificate',
          description: 'Certificate of compliance with EU food safety standards',
          issuingAuthority: 'European Commission',
          required: true,
        },
      ],
      CN: [
        {
          name: 'GACC Registration',
          description: 'Registration with General Administration of Customs China',
          issuingAuthority: 'GACC',
          required: true,
        },
      ],
    };

    return certMap[targetCountry] || [];
  }

  /**
   * Calculate overall compliance status based on warnings
   */
  calculateComplianceStatus(warnings: ComplianceWarning[]): ComplianceStatus {
    // If any error severity warnings exist, status is prohibited
    const hasErrors = warnings.some(w => w.severity === 'error');
    if (hasErrors) {
      return 'prohibited';
    }

    // If any warning severity warnings exist, status is warning
    const hasWarnings = warnings.some(w => w.severity === 'warning');
    if (hasWarnings) {
      return 'warning';
    }

    // Otherwise, approved (even with info messages)
    return 'approved';
  }

  /**
   * Save compliance check to database
   */
  async saveComplianceCheck(
    userId: string,
    productId: string,
    targetCountry: string,
    result: ComplianceResult
  ): Promise<ComplianceCheckResponse> {
    const complianceCheck = await prisma.complianceCheck.create({
      data: {
        userId,
        productId,
        targetCountry,
        status: result.status,
        warnings: result.warnings as any,
        requiredCertifications: result.requiredCertifications as any,
      },
    });

    return {
      id: complianceCheck.id,
      userId: complianceCheck.userId,
      productId: complianceCheck.productId,
      targetCountry: complianceCheck.targetCountry,
      status: complianceCheck.status as ComplianceStatus,
      warnings: complianceCheck.warnings as unknown as ComplianceWarning[],
      requiredCertifications: complianceCheck.requiredCertifications as unknown as Certification[],
      generatedLabelUrl: complianceCheck.generatedLabelUrl || undefined,
      createdAt: complianceCheck.createdAt,
    };
  }

  /**
   * Get compliance check history for a user
   */
  async getComplianceHistory(userId: string): Promise<ComplianceCheckWithProduct[]> {
    const checks = await prisma.complianceCheck.findMany({
      where: { userId },
      include: {
        product: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return checks.map(check => ({
      id: check.id,
      userId: check.userId,
      productId: check.productId,
      targetCountry: check.targetCountry,
      status: check.status as ComplianceStatus,
      warnings: check.warnings as unknown as ComplianceWarning[],
      requiredCertifications: check.requiredCertifications as unknown as Certification[],
      generatedLabelUrl: check.generatedLabelUrl || undefined,
      createdAt: check.createdAt,
      product: {
        id: check.product.id,
        userId: check.product.userId,
        name: check.product.name,
        ingredients: check.product.ingredients as unknown as any[],
        allergens: check.product.allergens as unknown as string[],
        nutritionalFacts: check.product.nutritionalFacts as any,
        countryOfOrigin: check.product.countryOfOrigin,
        createdAt: check.product.createdAt,
        updatedAt: check.product.updatedAt,
      },
    }));
  }

  /**
   * Get a specific compliance check by ID
   */
  async getComplianceCheckById(
    userId: string,
    checkId: string
  ): Promise<ComplianceCheckWithProduct | null> {
    const check = await prisma.complianceCheck.findFirst({
      where: {
        id: checkId,
        userId,
      },
      include: {
        product: true,
      },
    });

    if (!check) {
      return null;
    }

    return {
      id: check.id,
      userId: check.userId,
      productId: check.productId,
      targetCountry: check.targetCountry,
      status: check.status as ComplianceStatus,
      warnings: check.warnings as unknown as ComplianceWarning[],
      requiredCertifications: check.requiredCertifications as unknown as Certification[],
      generatedLabelUrl: check.generatedLabelUrl || undefined,
      createdAt: check.createdAt,
      product: {
        id: check.product.id,
        userId: check.product.userId,
        name: check.product.name,
        ingredients: check.product.ingredients as unknown as any[],
        allergens: check.product.allergens as unknown as string[],
        nutritionalFacts: check.product.nutritionalFacts as any,
        countryOfOrigin: check.product.countryOfOrigin,
        createdAt: check.product.createdAt,
        updatedAt: check.product.updatedAt,
      },
    };
  }
}

export default new ComplianceService();
