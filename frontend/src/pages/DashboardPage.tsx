import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12">
        {/* Header */}
        <div className="mb-8 sm:mb-12 animate-fade-in">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
            Welcome back{user?.companyName ? `, ${user.companyName}` : ''}!
          </h1>
          <p className="mt-2 text-base sm:text-lg text-gray-600 max-w-3xl">
            Manage your food products and ensure compliance with international regulations.
          </p>
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-12">
          <Link
            to="/products"
            className="group bg-white p-6 sm:p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                Products
              </h2>
              <div className="p-3 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
                <svg
                  className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600"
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
            </div>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              Manage your product catalog and add new products for compliance checking.
            </p>
          </Link>

          <Link
            to="/compliance-check"
            className="group bg-white p-6 sm:p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 group-hover:text-green-600 transition-colors">
                Check Compliance
              </h2>
              <div className="p-3 bg-green-50 rounded-lg group-hover:bg-green-100 transition-colors">
                <svg
                  className="w-6 h-6 sm:w-8 sm:h-8 text-green-600"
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
              </div>
            </div>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              Validate your products against destination country regulations.
            </p>
          </Link>

          <Link
            to="/compliance-history"
            className="group bg-white p-6 sm:p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1 sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 group-hover:text-purple-600 transition-colors">
                History
              </h2>
              <div className="p-3 bg-purple-50 rounded-lg group-hover:bg-purple-100 transition-colors">
                <svg
                  className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              View your compliance check history and regenerate labels.
            </p>
          </Link>
        </div>

        {/* Workflow Guide */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 sm:p-8 lg:p-10 shadow-sm">
          <h3 className="text-xl sm:text-2xl font-bold text-blue-900 mb-6 sm:mb-8">Complete Workflow Guide</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full flex items-center justify-center font-bold text-xl sm:text-2xl mb-3 sm:mb-4 shadow-lg">
                1
              </div>
              <h4 className="font-bold text-base sm:text-lg text-blue-900 mb-2">Add Product</h4>
              <p className="text-sm sm:text-base text-blue-800 leading-relaxed mb-3">
                Enter product details, ingredients, and nutritional facts
              </p>
              <Link
                to="/products"
                className="mt-auto inline-flex items-center text-sm sm:text-base text-blue-600 hover:text-blue-800 font-semibold transition-colors group"
              >
                Go to Products
                <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full flex items-center justify-center font-bold text-xl sm:text-2xl mb-3 sm:mb-4 shadow-lg">
                2
              </div>
              <h4 className="font-bold text-base sm:text-lg text-blue-900 mb-2">Check Compliance</h4>
              <p className="text-sm sm:text-base text-blue-800 leading-relaxed mb-3">
                Select target country and validate against regulations
              </p>
              <Link
                to="/compliance-check"
                className="mt-auto inline-flex items-center text-sm sm:text-base text-blue-600 hover:text-blue-800 font-semibold transition-colors group"
              >
                Check Now
                <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full flex items-center justify-center font-bold text-xl sm:text-2xl mb-3 sm:mb-4 shadow-lg">
                3
              </div>
              <h4 className="font-bold text-base sm:text-lg text-blue-900 mb-2">Generate Label</h4>
              <p className="text-sm sm:text-base text-blue-800 leading-relaxed mb-3">
                Create print-ready labels with translations and marks
              </p>
              <span className="mt-auto text-sm sm:text-base text-blue-700 italic font-medium">
                (After compliance check)
              </span>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full flex items-center justify-center font-bold text-xl sm:text-2xl mb-3 sm:mb-4 shadow-lg">
                4
              </div>
              <h4 className="font-bold text-base sm:text-lg text-blue-900 mb-2">View History</h4>
              <p className="text-sm sm:text-base text-blue-800 leading-relaxed mb-3">
                Access past checks and regenerate labels anytime
              </p>
              <Link
                to="/compliance-history"
                className="mt-auto inline-flex items-center text-sm sm:text-base text-blue-600 hover:text-blue-800 font-semibold transition-colors group"
              >
                View History
                <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
