import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import labelService from '../services/label.service';
import translationService from '../services/translation.service';
import complianceService from '../services/compliance.service';
import { LabelGenerationRequest } from '../types/label.types';

const prisma = new PrismaClient();

/**
 * Generate a PDF label from a compliance check
 * POST /api/labels/generate
 */
export const generateLabel = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = (req as any).userId;
    const { complianceCheckId } = req.body as LabelGenerationRequest;

    // Validate input
    if (!complianceCheckId) {
      res.status(400).json({
        error: {
          code: 'MISSING_COMPLIANCE_CHECK_ID',
          message: 'Compliance check ID is required',
          timestamp: new Date(),
        },
      });
      return;
    }

    // Retrieve compliance check with product data
    const complianceCheck = await complianceService.getComplianceCheckById(
      userId,
      complianceCheckId
    );

    if (!complianceCheck) {
      res.status(404).json({
        error: {
          code: 'COMPLIANCE_CHECK_NOT_FOUND',
          message: 'Compliance check not found or access denied',
          timestamp: new Date(),
        },
      });
      return;
    }

    // Get translated product data (skip if translation API key is not configured)
    let translatedProduct;
    try {
      translatedProduct = await translationService.translateProductInfo(
        complianceCheck.product,
        complianceCheck.targetCountry
      );
    } catch (error) {
      console.warn('Translation failed, using original product data:', error);
      // Use original product data if translation fails - wrap it in expected structure
      translatedProduct = {
        originalProduct: complianceCheck.product,
        targetLanguage: 'en',
        translatedName: complianceCheck.product.name,
        translatedIngredients: complianceCheck.product.ingredients.map((i: any) => i.name),
        translatedAllergens: complianceCheck.product.allergens,
        translatedNutritionalLabels: {
          servingSize: 'Serving Size',
          calories: 'Calories',
          totalFat: 'Total Fat',
          saturatedFat: 'Saturated Fat',
          transFat: 'Trans Fat',
          cholesterol: 'Cholesterol',
          sodium: 'Sodium',
          totalCarbohydrate: 'Total Carbohydrate',
          dietaryFiber: 'Dietary Fiber',
          sugars: 'Sugars',
          protein: 'Protein',
        },
        translationDate: new Date(),
      };
    }

    // Generate PDF label
    const labelResult = await labelService.generateLabel(
      translatedProduct,
      complianceCheck,
      complianceCheck.targetCountry
    );

    // Optionally save generated PDF URL to ComplianceCheck record
    // In a production system, you would upload the PDF to cloud storage
    // and save the URL. For now, we'll just update the record with a placeholder
    const labelUrl = `/labels/${labelResult.filename}`;
    
    await prisma.complianceCheck.update({
      where: { id: complianceCheckId },
      data: { generatedLabelUrl: labelUrl },
    });

    // Set proper headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${labelResult.filename}"`
    );
    res.setHeader('Content-Length', labelResult.pdfBuffer.length);

    // Send PDF buffer
    res.send(labelResult.pdfBuffer);
  } catch (error) {
    console.error('Label generation error:', error);
    
    res.status(500).json({
      error: {
        code: 'LABEL_GENERATION_FAILED',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to generate label',
        timestamp: new Date(),
      },
    });
  }
};
