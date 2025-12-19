import { Request, Response } from 'express';
import translationService from '../services/translation.service';
import productService from '../services/product.service';

export const translateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId, targetCountry } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
          timestamp: new Date(),
        },
      });
      return;
    }

    // Validate required fields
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

    // Get the product
    const product = await productService.getProduct(userId, productId);

    if (!product) {
      res.status(404).json({
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Product not found',
          timestamp: new Date(),
        },
      });
      return;
    }

    // Translate the product
    const translatedProduct = await translationService.translateProductInfo(
      product,
      targetCountry
    );

    res.status(200).json(translatedProduct);
  } catch (error) {
    console.error('Translation error:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: error.message,
            timestamp: new Date(),
          },
        });
        return;
      }
      
      if (error.message.includes('not configured')) {
        res.status(503).json({
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: 'Translation service is not configured',
            timestamp: new Date(),
          },
        });
        return;
      }
    }

    res.status(500).json({
      error: {
        code: 'TRANSLATION_ERROR',
        message: 'Failed to translate product',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      },
    });
  }
};

export const getRequiredLanguages = async (req: Request, res: Response): Promise<void> => {
  try {
    const { countryCode } = req.params;

    if (!countryCode) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Country code is required',
          timestamp: new Date(),
        },
      });
      return;
    }

    const languages = await translationService.getRequiredLanguages(countryCode);

    res.status(200).json({
      countryCode,
      requiredLanguages: languages,
    });
  } catch (error) {
    console.error('Error fetching required languages:', error);
    
    if (error instanceof Error && error.message.includes('not found')) {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: error.message,
          timestamp: new Date(),
        },
      });
      return;
    }

    res.status(500).json({
      error: {
        code: 'SERVER_ERROR',
        message: 'Failed to fetch required languages',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      },
    });
  }
};
