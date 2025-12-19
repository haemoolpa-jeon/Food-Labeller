import { PrismaClient, Product } from '@prisma/client';
import { ProductInput, ProductResponse, Ingredient, NutritionalFacts } from '../types/product.types';

const prisma = new PrismaClient();

export class ProductService {
  /**
   * Save a new product for a user
   */
  async saveProduct(userId: string, input: ProductInput): Promise<ProductResponse> {
    // Validate required fields
    this.validateProductInput(input);

    // Create product
    const product = await prisma.product.create({
      data: {
        userId,
        name: input.name,
        ingredients: input.ingredients as any,
        allergens: input.allergens as any,
        nutritionalFacts: input.nutritionalFacts as any,
        countryOfOrigin: input.countryOfOrigin,
      },
    });

    return this.formatProductResponse(product);
  }

  /**
   * Get all products for a user
   */
  async getProducts(userId: string): Promise<ProductResponse[]> {
    const products = await prisma.product.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return products.map(product => this.formatProductResponse(product));
  }

  /**
   * Get a single product by ID with authorization check
   */
  async getProduct(userId: string, productId: string): Promise<ProductResponse> {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Verify user ownership
    if (product.userId !== userId) {
      throw new Error('Unauthorized access to product');
    }

    return this.formatProductResponse(product);
  }

  /**
   * Update a product with user ownership verification
   */
  async updateProduct(
    userId: string,
    productId: string,
    updates: Partial<ProductInput>
  ): Promise<ProductResponse> {
    // First verify the product exists and user owns it
    const existingProduct = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!existingProduct) {
      throw new Error('Product not found');
    }

    // Verify user ownership
    if (existingProduct.userId !== userId) {
      throw new Error('Unauthorized access to product');
    }

    // Validate updates if provided
    if (updates.name !== undefined || updates.ingredients !== undefined || 
        updates.allergens !== undefined || updates.nutritionalFacts !== undefined ||
        updates.countryOfOrigin !== undefined) {
      this.validateProductInput({
        name: updates.name ?? existingProduct.name,
        ingredients: updates.ingredients ?? (existingProduct.ingredients as unknown as Ingredient[]),
        allergens: updates.allergens ?? (existingProduct.allergens as unknown as string[]),
        nutritionalFacts: updates.nutritionalFacts ?? (existingProduct.nutritionalFacts as unknown as NutritionalFacts),
        countryOfOrigin: updates.countryOfOrigin ?? existingProduct.countryOfOrigin,
      });
    }

    // Update product
    const product = await prisma.product.update({
      where: { id: productId },
      data: {
        ...(updates.name && { name: updates.name }),
        ...(updates.ingredients && { ingredients: updates.ingredients as any }),
        ...(updates.allergens && { allergens: updates.allergens as any }),
        ...(updates.nutritionalFacts && { nutritionalFacts: updates.nutritionalFacts as any }),
        ...(updates.countryOfOrigin && { countryOfOrigin: updates.countryOfOrigin }),
      },
    });

    return this.formatProductResponse(product);
  }

  /**
   * Delete a product with user ownership verification
   */
  async deleteProduct(userId: string, productId: string): Promise<void> {
    // First verify the product exists and user owns it
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Verify user ownership
    if (product.userId !== userId) {
      throw new Error('Unauthorized access to product');
    }

    // Delete product
    await prisma.product.delete({
      where: { id: productId },
    });
  }

  /**
   * Validate product input data
   */
  private validateProductInput(input: ProductInput): void {
    // Validate product name
    if (!input.name || input.name.trim().length === 0) {
      throw new Error('Product name is required');
    }

    // Validate ingredients
    if (!input.ingredients || !Array.isArray(input.ingredients) || input.ingredients.length === 0) {
      throw new Error('At least one ingredient is required');
    }

    // Validate each ingredient
    input.ingredients.forEach((ingredient, index) => {
      if (!ingredient.name || ingredient.name.trim().length === 0) {
        throw new Error(`Ingredient at position ${index + 1} must have a name`);
      }
      if (ingredient.percentage !== undefined && (ingredient.percentage < 0 || ingredient.percentage > 100)) {
        throw new Error(`Ingredient percentage must be between 0 and 100`);
      }
    });

    // Validate allergens
    if (!input.allergens || !Array.isArray(input.allergens)) {
      throw new Error('Allergens must be an array');
    }

    // Validate nutritional facts
    if (!input.nutritionalFacts) {
      throw new Error('Nutritional facts are required');
    }

    const { nutritionalFacts } = input;
    
    if (!nutritionalFacts.servingSize || nutritionalFacts.servingSize.trim().length === 0) {
      throw new Error('Serving size is required');
    }

    if (nutritionalFacts.servingsPerContainer === undefined || nutritionalFacts.servingsPerContainer <= 0) {
      throw new Error('Servings per container must be greater than 0');
    }

    // Validate numeric nutritional values
    const numericFields = [
      'calories', 'totalFat', 'saturatedFat', 'transFat', 'cholesterol',
      'sodium', 'totalCarbohydrate', 'dietaryFiber', 'sugars', 'protein'
    ];

    numericFields.forEach(field => {
      const value = nutritionalFacts[field as keyof NutritionalFacts];
      if (value === undefined || typeof value !== 'number' || value < 0) {
        throw new Error(`${field} must be a non-negative number`);
      }
    });

    // Validate country of origin
    if (!input.countryOfOrigin || input.countryOfOrigin.trim().length === 0) {
      throw new Error('Country of origin is required');
    }
  }

  /**
   * Format product response to match ProductResponse interface
   */
  private formatProductResponse(product: Product): ProductResponse {
    return {
      id: product.id,
      userId: product.userId,
      name: product.name,
      ingredients: product.ingredients as unknown as Ingredient[],
      allergens: product.allergens as unknown as string[],
      nutritionalFacts: product.nutritionalFacts as unknown as NutritionalFacts,
      countryOfOrigin: product.countryOfOrigin,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}

export default new ProductService();
