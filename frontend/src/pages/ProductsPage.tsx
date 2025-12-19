import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../lib/axios';
import { Product, ProductInput } from '../types/product.types';
import ProductForm from '../components/ProductForm';
import ProductList from '../components/ProductList';
import WorkflowBreadcrumb from '../components/WorkflowBreadcrumb';
import { useToast } from '../contexts/ToastContext';
import { getErrorMessage } from '../utils/errorHandling';
import ErrorRetry from '../components/ErrorRetry';

const ProductsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingProducts, setIsFetchingProducts] = useState(true);
  const [deletingProductId, setDeletingProductId] = useState<string | undefined>();
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Fetch products on mount
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setIsFetchingProducts(true);
      setFetchError(null);
      const response = await axios.get<Product[]>('/products');
      setProducts(response.data);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      const errorMsg = getErrorMessage(err);
      setFetchError(errorMsg);
    } finally {
      setIsFetchingProducts(false);
    }
  };

  const handleSubmit = async (data: ProductInput) => {
    try {
      setIsLoading(true);

      let savedProduct: Product;
      if (selectedProduct) {
        // Update existing product
        const response = await axios.put<Product>(`/products/${selectedProduct.id}`, data);
        setProducts((prev) =>
          prev.map((p) => (p.id === selectedProduct.id ? response.data : p))
        );
        savedProduct = response.data;
        toast.success('Product updated successfully!');
      } else {
        // Create new product
        const response = await axios.post<Product>('/products', data);
        setProducts((prev) => [...prev, response.data]);
        savedProduct = response.data;
        toast.success('Product created successfully!');
      }

      // Reset form
      setSelectedProduct(null);
      setShowForm(false);

      // Offer to check compliance
      const shouldCheckCompliance = window.confirm(
        'Product saved! Would you like to check compliance for a target country now?'
      );
      if (shouldCheckCompliance) {
        navigate(`/compliance-check?productId=${savedProduct.id}`);
      }
    } catch (err: any) {
      console.error('Failed to save product:', err);
      const errorMessage = getErrorMessage(err);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setShowForm(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      setDeletingProductId(productId);
      await axios.delete(`/products/${productId}`);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      toast.success('Product deleted successfully!');

      // If the deleted product was selected, clear selection
      if (selectedProduct?.id === productId) {
        setSelectedProduct(null);
        setShowForm(false);
      }
    } catch (err: any) {
      console.error('Failed to delete product:', err);
      const errorMessage = getErrorMessage(err);
      toast.error(errorMessage);
    } finally {
      setDeletingProductId(undefined);
    }
  };

  const handleNewProduct = () => {
    setSelectedProduct(null);
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setSelectedProduct(null);
    setShowForm(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <WorkflowBreadcrumb />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">Products</h1>
              <p className="mt-2 text-sm sm:text-base text-gray-600">
                Manage your food products for compliance checking
              </p>
            </div>
            {!showForm && (
              <button
                onClick={handleNewProduct}
                className="inline-flex items-center justify-center px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-600 text-white text-sm sm:text-base font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors shadow-sm hover:shadow-md"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Product
              </button>
            )}
          </div>
        </div>

        {/* Product Form */}
        {showForm && (
          <div className="mb-6 sm:mb-8 bg-white rounded-xl shadow-sm p-4 sm:p-6 lg:p-8 animate-slide-up">
            <div className="flex justify-between items-center mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
                {selectedProduct ? 'Edit Product' : 'New Product'}
              </h2>
              <button
                onClick={handleCancelForm}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500"
                aria-label="Cancel"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ProductForm
              onSubmit={handleSubmit}
              initialData={
                selectedProduct
                  ? {
                      name: selectedProduct.name,
                      ingredients: selectedProduct.ingredients,
                      allergens: selectedProduct.allergens,
                      nutritionalFacts: selectedProduct.nutritionalFacts,
                      countryOfOrigin: selectedProduct.countryOfOrigin,
                    }
                  : undefined
              }
              isLoading={isLoading}
            />
          </div>
        )}

        {/* Product List */}
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 sm:mb-6">Your Products</h2>
          {fetchError ? (
            <ErrorRetry
              error={fetchError}
              onRetry={fetchProducts}
              isRetrying={isFetchingProducts}
            />
          ) : (
            <ProductList
              products={products}
              onSelectProduct={handleSelectProduct}
              onDeleteProduct={handleDeleteProduct}
              deletingProductId={deletingProductId}
              isLoading={isFetchingProducts}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
