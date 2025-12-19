import { Request, Response } from 'express';
import complianceService from '../services/compliance.service';
import { PrismaClient } from '@prisma/client';
import { ComplianceCheckInput } from '../types/compliance.types';
import { ProductResponse } from '../types/product.types';

const prisma = new PrismaClient();

/**
 * POST /api/compliance/check
 * Perform compliance check for a product against target country
 */
export const checkCompliance = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { productId, targetCountry }: ComplianceCheckInput = req.body;

    // Validate input
    if (!productId || !targetCountry) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Product ID and target country are required',
          timestamp: new Date(),
        },
      });
      return;
    }

    // Fetch product and verify ownership
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        userId,
      },
    });

    if (!product) {
      res.status(404).json({
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Product not found or access denied',
          timestamp: new Date(),
        },
      });
      return;
    }

    // Convert product to ProductResponse format
    const productResponse: ProductResponse = {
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

    // Perform compliance validation
    const result = await complianceService.validateProduct(
      productResponse,
      targetCountry
    );

    // Save compliance check to database
    const savedCheck = await complianceService.saveComplianceCheck(
      userId,
      productId,
      targetCountry,
      result
    );

    res.status(200).json({ complianceCheck: savedCheck });
  } catch (error: any) {
    console.error('Error checking compliance:', error);
    
    if (error.message?.includes('Regulations not found')) {
      res.status(404).json({
        error: {
          code: 'REGULATIONS_NOT_FOUND',
          message: error.message,
          timestamp: new Date(),
        },
      });
      return;
    }

    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to check compliance',
        details: error.message,
        timestamp: new Date(),
      },
    });
  }
};

/**
 * GET /api/compliance/history
 * Get compliance check history for the authenticated user
 */
export const getComplianceHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;

    const history = await complianceService.getComplianceHistory(userId);

    res.status(200).json(history);
  } catch (error: any) {
    console.error('Error fetching compliance history:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch compliance history',
        details: error.message,
        timestamp: new Date(),
      },
    });
  }
};

/**
 * GET /api/compliance/:id
 * Get a specific compliance check by ID
 */
export const getComplianceCheckById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Compliance check ID is required',
          timestamp: new Date(),
        },
      });
      return;
    }

    const check = await complianceService.getComplianceCheckById(userId, id);

    if (!check) {
      res.status(404).json({
        error: {
          code: 'COMPLIANCE_CHECK_NOT_FOUND',
          message: 'Compliance check not found or access denied',
          timestamp: new Date(),
        },
      });
      return;
    }

    res.status(200).json(check);
  } catch (error: any) {
    console.error('Error fetching compliance check:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to fetch compliance check',
        details: error.message,
        timestamp: new Date(),
      },
    });
  }
};
