import { Router } from 'express';
import {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// All product routes require authentication
router.use(authenticateToken);

// POST /api/products - Create a new product
router.post('/', createProduct);

// GET /api/products - Get all products for authenticated user
router.get('/', getProducts);

// GET /api/products/:id - Get a single product
router.get('/:id', getProduct);

// PUT /api/products/:id - Update a product
router.put('/:id', updateProduct);

// DELETE /api/products/:id - Delete a product
router.delete('/:id', deleteProduct);

export default router;
