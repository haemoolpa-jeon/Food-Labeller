import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Product } from '../types/product.types';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onDelete: (productId: string) => void;
  isDeleting?: boolean;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect, onDelete, isDeleting = false }) => {
  const navigate = useNavigate();

  const handleCheckCompliance = () => {
    navigate(`/compliance-check?productId=${product.id}`);
  };
  return (
    <div className="group bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 p-5 sm:p-6 border border-gray-200 hover:border-blue-200 transform hover:-translate-y-1">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>
          <div className="flex items-center mt-2 text-xs sm:text-sm text-gray-500">
            <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="truncate">{product.countryOfOrigin}</span>
          </div>
        </div>
        <div className="flex gap-1 ml-2">
          <button
            onClick={() => onSelect(product)}
            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            title="Edit product"
            aria-label="Edit product"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={() => onDelete(product.id)}
            disabled={isDeleting}
            className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500"
            title="Delete product"
            aria-label="Delete product"
          >
            {isDeleting ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-3">
        <div>
          <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1">Ingredients</p>
          <p className="text-sm text-gray-600 line-clamp-2">
            {product.ingredients.length > 0
              ? product.ingredients.map((ing) => ing.name).join(', ')
              : 'No ingredients listed'}
          </p>
        </div>

        {product.allergens.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">Allergens</p>
            <div className="flex flex-wrap gap-1.5">
              {product.allergens.map((allergen) => (
                <span
                  key={allergen}
                  className="inline-flex items-center px-2.5 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full"
                >
                  {allergen}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div>
            <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Calories</p>
            <p className="text-sm font-medium text-gray-900 mt-0.5">
              {product.nutritionalFacts.calories} <span className="text-xs text-gray-500">per {product.nutritionalFacts.servingSize}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">
              {new Date(product.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-5 pt-4 border-t border-gray-200">
        <button
          onClick={handleCheckCompliance}
          className="w-full px-4 py-2.5 bg-gradient-to-r from-green-600 to-green-700 text-white text-sm font-semibold rounded-lg hover:from-green-700 hover:to-green-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 flex items-center justify-center shadow-sm hover:shadow-md"
        >
          <svg
            className="w-4 h-4 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          Check Compliance
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
