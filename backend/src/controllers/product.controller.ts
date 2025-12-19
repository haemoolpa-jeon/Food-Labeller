import { Request, Response } from 'express';
import { ProductService } from '../services/product.service';

const productService = new ProductService();

/**
 * Create a new product
 * POST /api/products
 */
export async function createProduct(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const { name, ingredients, allergens, nutritionalFacts, countryOfOrigin } = req.body;

    // Validate required fields
    if (!name || !ingredients || !allergens || !nutritionalFacts || !countryOfOrigin) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'All product fields are required: name, ingredients, allergens, nutritionalFacts, countryOfOrigin',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const product = await productService.saveProduct(req.user.userId, {
      name,
      ingredients,
      allergens,
      nutritionalFacts,
      countryOfOrigin,
    });

    res.status(201).json(product);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to create product';
    
    res.status(400).json({
      error: {
        code: 'PRODUCT_CREATION_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Get all products for the authenticated user
 * GET /api/products
 */
export async function getProducts(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const products = await productService.getProducts(req.user.userId);

    res.status(200).json(products);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve products';
    
    res.status(500).json({
      error: {
        code: 'PRODUCTS_RETRIEVAL_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Get a single product by ID
 * GET /api/products/:id
 */
export async function getProduct(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Product ID is required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const product = await productService.getProduct(req.user.userId, id);

    res.status(200).json(product);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve product';
    
    // Check if it's an authorization error
    if (errorMessage.includes('Unauthorized') || errorMessage.includes('not found')) {
      res.status(404).json({
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: errorMessage,
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    res.status(500).json({
      error: {
        code: 'PRODUCT_RETRIEVAL_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Update a product
 * PUT /api/products/:id
 */
export async function updateProduct(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const { id } = req.params;
    const { name, ingredients, allergens, nutritionalFacts, countryOfOrigin } = req.body;

    if (!id) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Product ID is required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    // At least one field must be provided for update
    if (!name && !ingredients && !allergens && !nutritionalFacts && !countryOfOrigin) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'At least one field must be provided for update',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const product = await productService.updateProduct(req.user.userId, id, {
      name,
      ingredients,
      allergens,
      nutritionalFacts,
      countryOfOrigin,
    });

    res.status(200).json(product);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to update product';
    
    // Check if it's an authorization error
    if (errorMessage.includes('Unauthorized') || errorMessage.includes('not found')) {
      res.status(404).json({
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: errorMessage,
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    res.status(400).json({
      error: {
        code: 'PRODUCT_UPDATE_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

/**
 * Delete a product
 * DELETE /api/products/:id
 */
export async function deleteProduct(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'User authentication required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Product ID is required',
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    await productService.deleteProduct(req.user.userId, id);

    res.status(204).send();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to delete product';
    
    // Check if it's an authorization error
    if (errorMessage.includes('Unauthorized') || errorMessage.includes('not found')) {
      res.status(404).json({
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: errorMessage,
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    res.status(500).json({
      error: {
        code: 'PRODUCT_DELETION_FAILED',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
