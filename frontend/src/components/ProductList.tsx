import React from 'react';
import { Product } from '../types/product.types';
import ProductCard from './ProductCard';

interface ProductListProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  deletingProductId?: string;
  isLoading?: boolean;
}

const ProductList: React.FC<ProductListProps> = ({
  products,
  onSelectProduct,
  onDeleteProduct,
  deletingProductId,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-12 sm:py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-dashed border-gray-300 animate-fade-in">
        <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 rounded-full mb-4">
          <svg
            className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
        </div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900">No products yet</h3>
        <p className="mt-2 text-sm sm:text-base text-gray-500 max-w-sm mx-auto px-4">
          Get started by creating your first product to check compliance.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onSelect={onSelectProduct}
          onDelete={onDeleteProduct}
          isDeleting={deletingProductId === product.id}
        />
      ))}
    </div>
  );
};

export default ProductList;
