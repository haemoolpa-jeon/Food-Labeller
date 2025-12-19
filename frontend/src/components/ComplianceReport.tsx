import React, { useState } from 'react';
import { ComplianceCheck } from '../types/compliance.types';
import IngredientWarning from './IngredientWarning';
import LabelPreview from './LabelPreview';
import DownloadButton from './DownloadButton';

interface ComplianceReportProps {
  complianceCheck: ComplianceCheck;
}

const ComplianceReport: React.FC<ComplianceReportProps> = ({ complianceCheck }) => {
  const [labelUrl, setLabelUrl] = useState<string | null>(
    complianceCheck.generatedLabelUrl || null
  );

  const handleLabelSuccess = (url: string) => {
    setLabelUrl(url);
  };

  const handleLabelError = (error: string) => {
    console.error('Label generation error:', error);
  };

  const getStatusConfig = () => {
    switch (complianceCheck.status) {
      case 'approved':
        return {
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          textColor: 'text-green-900',
          iconColor: 'text-green-600',
          label: 'Approved',
          icon: (
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
          ),
          message: 'Your product meets all regulatory requirements for the target country.',
        };
      case 'warning':
        return {
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          textColor: 'text-yellow-900',
          iconColor: 'text-yellow-600',
          label: 'Warning',
          icon: (
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
          ),
          message: 'Your product has some issues that need attention before export.',
        };
      case 'prohibited':
        return {
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          textColor: 'text-red-900',
          iconColor: 'text-red-600',
          label: 'Prohibited',
          icon: (
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
          ),
          message: 'Your product cannot be exported to the target country due to regulatory violations.',
        };
      default:
        return {
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          textColor: 'text-gray-900',
          iconColor: 'text-gray-600',
          label: 'Unknown',
          icon: null,
          message: 'Compliance status unknown.',
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden animate-slide-up">
      {/* Status Header */}
      <div className={`border-b ${statusConfig.borderColor} ${statusConfig.bgColor} p-4 sm:p-6 lg:p-8`}>
        <div className="flex items-start sm:items-center gap-3 sm:gap-4">
          <div className={`${statusConfig.iconColor} flex-shrink-0`}>
            {statusConfig.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className={`text-xl sm:text-2xl lg:text-3xl font-bold ${statusConfig.textColor}`}>
              {statusConfig.label}
            </h2>
            <p className={`mt-1 sm:mt-2 text-sm sm:text-base ${statusConfig.textColor} opacity-90 leading-relaxed`}>
              {statusConfig.message}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
        {/* Product and Country Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pb-6 border-b border-gray-200">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wide">Product</p>
            <p className="mt-1 sm:mt-2 text-base sm:text-lg font-semibold text-gray-900">{complianceCheck.productName}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wide">Target Country</p>
            <p className="mt-1 sm:mt-2 text-base sm:text-lg font-semibold text-gray-900">{complianceCheck.targetCountry}</p>
          </div>
          <div>
            <p className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wide">Check Date</p>
            <p className="mt-1 sm:mt-2 text-sm text-gray-900">
              {new Date(complianceCheck.createdAt).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wide">Check ID</p>
            <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-gray-900 font-mono break-all">{complianceCheck.id}</p>
          </div>
        </div>

        {/* Warnings Section */}
        {complianceCheck.warnings.length > 0 && (
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
              Issues Found ({complianceCheck.warnings.length})
            </h3>
            <div className="space-y-3 sm:space-y-4">
              {complianceCheck.warnings.map((warning, index) => (
                <IngredientWarning key={index} warning={warning} />
              ))}
            </div>
          </div>
        )}

        {/* Required Certifications Section */}
        {complianceCheck.requiredCertifications.length > 0 && (
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
              Required Certifications
            </h3>
            <div className="space-y-3 sm:space-y-4">
              {complianceCheck.requiredCertifications.map((cert, index) => (
                <div
                  key={index}
                  className={`border rounded-lg p-4 ${
                    cert.required
                      ? 'bg-blue-50 border-blue-200'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-start">
                    <div className={cert.required ? 'text-blue-600' : 'text-gray-600'}>
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div className="ml-3 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className={`text-sm font-medium ${
                          cert.required ? 'text-blue-900' : 'text-gray-900'
                        }`}>
                          {cert.name}
                          {cert.required && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              Required
                            </span>
                          )}
                        </h4>
                      </div>
                      <p className={`mt-1 text-sm ${
                        cert.required ? 'text-blue-700' : 'text-gray-700'
                      }`}>
                        {cert.description}
                      </p>
                      <p className={`mt-2 text-xs ${
                        cert.required ? 'text-blue-600' : 'text-gray-600'
                      }`}>
                        <span className="font-medium">Issuing Authority:</span> {cert.issuingAuthority}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Issues Message */}
        {complianceCheck.warnings.length === 0 && complianceCheck.requiredCertifications.length === 0 && (
          <div className="text-center py-8">
            <div className="text-green-600 mb-2">
              <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <p className="text-lg font-medium text-gray-900">All Clear!</p>
            <p className="mt-1 text-sm text-gray-600">
              No issues or special requirements found for this product.
            </p>
          </div>
        )}

        {/* Label Generation Section - Only show for approved products */}
        {complianceCheck.status === 'approved' && (
          <div className="pt-6 sm:pt-8 border-t border-gray-200">
            <div className="mb-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">
                Generate Compliance Label
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4 leading-relaxed">
                Your product meets all requirements. Generate a print-ready label with all required regulatory marks and translations.
              </p>
              
              <DownloadButton
                complianceCheckId={complianceCheck.id}
                onSuccess={handleLabelSuccess}
                onError={handleLabelError}
              />
            </div>

            {/* Label Preview */}
            <LabelPreview pdfUrl={labelUrl} isLoading={false} />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end pt-6 sm:pt-8 border-t border-gray-200">
          <button
            onClick={() => window.print()}
            className="px-4 sm:px-6 py-2.5 bg-gray-600 text-white text-sm font-medium rounded-lg hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors shadow-sm print:hidden"
          >
            <svg className="w-4 h-4 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default ComplianceReport;
