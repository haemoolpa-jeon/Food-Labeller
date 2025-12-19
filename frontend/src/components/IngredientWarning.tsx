import React from 'react';
import { ComplianceWarning } from '../types/compliance.types';

interface IngredientWarningProps {
  warning: ComplianceWarning;
}

const IngredientWarning: React.FC<IngredientWarningProps> = ({ warning }) => {
  const getSeverityStyles = () => {
    switch (warning.severity) {
      case 'error':
        return {
          container: 'bg-red-50 border-red-200',
          icon: 'text-red-600',
          title: 'text-red-900',
          text: 'text-red-700',
        };
      case 'warning':
        return {
          container: 'bg-yellow-50 border-yellow-200',
          icon: 'text-yellow-600',
          title: 'text-yellow-900',
          text: 'text-yellow-700',
        };
      case 'info':
        return {
          container: 'bg-blue-50 border-blue-200',
          icon: 'text-blue-600',
          title: 'text-blue-900',
          text: 'text-blue-700',
        };
      default:
        return {
          container: 'bg-gray-50 border-gray-200',
          icon: 'text-gray-600',
          title: 'text-gray-900',
          text: 'text-gray-700',
        };
    }
  };

  const getTypeLabel = () => {
    switch (warning.type) {
      case 'banned_ingredient':
        return 'Banned Ingredient';
      case 'restricted_ingredient':
        return 'Restricted Ingredient';
      case 'missing_certification':
        return 'Missing Certification';
      case 'labeling_requirement':
        return 'Labeling Requirement';
      default:
        return 'Notice';
    }
  };

  const getIcon = () => {
    switch (warning.severity) {
      case 'error':
        return (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'warning':
        return (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      case 'info':
        return (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  const styles = getSeverityStyles();

  return (
    <div className={`border rounded-lg p-4 ${styles.container}`}>
      <div className="flex items-start">
        <div className={`flex-shrink-0 ${styles.icon}`}>
          {getIcon()}
        </div>
        <div className="ml-3 flex-1">
          <div className="flex items-center justify-between">
            <h4 className={`text-sm font-medium ${styles.title}`}>
              {getTypeLabel()}
              {warning.ingredient && `: ${warning.ingredient}`}
            </h4>
          </div>
          <p className={`mt-1 text-sm ${styles.text}`}>
            {warning.message}
          </p>
          <p className={`mt-2 text-xs ${styles.text} opacity-75`}>
            <span className="font-medium">Regulation:</span> {warning.regulationReference}
          </p>
        </div>
      </div>
    </div>
  );
};

export default IngredientWarning;
