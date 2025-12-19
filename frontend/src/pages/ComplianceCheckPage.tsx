import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axiosInstance from '../lib/axios';
import { Product } from '../types/product.types';
import { ComplianceResult } from '../types/compliance.types';
import CountrySelector from '../components/CountrySelector';
import ComplianceReport from '../components/ComplianceReport';
import WorkflowBreadcrumb from '../components/WorkflowBreadcrumb';
import { useToast } from '../contexts/ToastContext';
import { getErrorMessage } from '../utils/errorHandling';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorRetry from '../components/ErrorRetry';

const ComplianceCheckPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [targetCountry, setTargetCountry] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [complianceResult, setComplianceResult] = useState<ComplianceResult | null>(null);

  // Load products on mount
  useEffect(() => {
    fetchProducts();
  }, [searchParams]);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      setFetchError(null);
      const response = await axiosInstance.get<Product[]>('/products');
      setProducts(response.data);
      
      // Pre-select product from URL params if available
      const productIdParam = searchParams.get('productId');
      if (productIdParam && response.data.some(p => p.id === productIdParam)) {
        setSelectedProductId(productIdParam);
      }
    } catch (err: any) {
      console.error('Error fetching products:', err);
      const errorMsg = getErrorMessage(err);
      setFetchError(errorMsg);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleCheckCompliance = async () => {
    if (!selectedProductId || !targetCountry) {
      toast.warning('Please select both a product and target country');
      return;
    }

    try {
      setLoading(true);
      setComplianceResult(null);

      const response = await axiosInstance.post<ComplianceResult>('/compliance/check', {
        productId: selectedProductId,
        targetCountry,
      });

      console.log('Compliance response:', response.data);
      setComplianceResult(response.data);
      toast.success('Compliance check completed');

      // Scroll to results
      setTimeout(() => {
        const resultsElement = document.getElementById('compliance-results');
        if (resultsElement) {
          resultsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (err: any) {
      const errorMsg = getErrorMessage(err);
      toast.error(errorMsg);
      console.error('Error checking compliance:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewCheck = () => {
    setComplianceResult(null);
    setSelectedProductId('');
    setTargetCountry('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedProduct = products.find(p => p.id === selectedProductId);

  return (
    <div className="min-h-screen bg-gray-50">
      <WorkflowBreadcrumb />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">Compliance Check</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            Validate your product against destination country regulations
          </p>
        </div>

        {/* Product and Country Selection */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 sm:mb-6">Select Product and Target Country</h2>
          
          {loadingProducts ? (
            <div className="text-center py-8">
              <LoadingSpinner size="md" text="Loading products..." />
            </div>
          ) : fetchError ? (
            <ErrorRetry
              error={fetchError}
              onRetry={fetchProducts}
              isRetrying={loadingProducts}
            />
          ) : products.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">You don't have any products yet.</p>
              <button
                onClick={() => navigate('/products')}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Add Your First Product
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Product Selection */}
              <div>
                <label htmlFor="product" className="block text-sm font-medium text-gray-700 mb-2">
                  Select Product *
                </label>
                <select
                  id="product"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  disabled={loading}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 px-3 py-2 border"
                >
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.countryOfOrigin})
                    </option>
                  ))}
                </select>
              </div>

              {/* Country Selection */}
              <div>
                <label htmlFor="targetCountry" className="block text-sm font-medium text-gray-700 mb-2">
                  Target Country *
                </label>
                <CountrySelector
                  value={targetCountry}
                  onChange={setTargetCountry}
                  disabled={loading}
                />
              </div>

              {/* Selected Product Info */}
              {selectedProduct && (
                <div className="mt-4 p-4 bg-gray-50 rounded-md">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">Product Details</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><span className="font-medium">Name:</span> {selectedProduct.name}</p>
                    <p><span className="font-medium">Origin:</span> {selectedProduct.countryOfOrigin}</p>
                    <p><span className="font-medium">Ingredients:</span> {selectedProduct.ingredients.map(i => i.name).join(', ')}</p>
                    {selectedProduct.allergens.length > 0 && (
                      <p><span className="font-medium">Allergens:</span> {selectedProduct.allergens.join(', ')}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Check Compliance Button */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleCheckCompliance}
                  disabled={loading || !selectedProductId || !targetCountry}
                  className="w-full sm:w-auto px-6 sm:px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm sm:text-base font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  {loading ? (
                    <>
                      <div className="inline-block animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                      Checking Compliance...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-5 h-5 mr-2"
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
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Compliance Report */}
        {complianceResult && (
          <div id="compliance-results">
            <ComplianceReport complianceCheck={complianceResult.complianceCheck} />
            
            {/* Action Buttons */}
            <div className="mt-6 sm:mt-8 bg-white rounded-xl shadow-sm p-4 sm:p-6 lg:p-8">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <div className="flex-1">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900">What's Next?</h3>
                  <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                    {complianceResult.complianceCheck.status === 'approved'
                      ? 'Your product is approved! Generate a label or check another product.'
                      : complianceResult.complianceCheck.status === 'warning'
                      ? 'Review the warnings and make necessary adjustments to your product.'
                      : 'Your product cannot be exported. Please review the issues and modify your product.'}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleNewCheck}
                    className="px-4 sm:px-6 py-2.5 bg-gray-600 text-white text-sm font-medium rounded-lg hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors shadow-sm"
                  >
                    New Check
                  </button>
                  <button
                    onClick={() => navigate('/compliance-history')}
                    className="px-4 sm:px-6 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors shadow-sm"
                  >
                    View History
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplianceCheckPage;
