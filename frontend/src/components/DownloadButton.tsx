import React, { useState } from 'react';
import axiosInstance from '../lib/axios';

interface DownloadButtonProps {
  complianceCheckId: string;
  onSuccess?: (pdfUrl: string) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
  className?: string;
}

const DownloadButton: React.FC<DownloadButtonProps> = ({
  complianceCheckId,
  onSuccess,
  onError,
  disabled = false,
  className = '',
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateAndDownload = async () => {
    try {
      setIsGenerating(true);
      setError(null);

      // Make API request to generate label
      const response = await axiosInstance.post(
        '/labels/generate',
        { complianceCheckId },
        {
          responseType: 'blob', // Important for handling binary data
        }
      );

      // Create a blob URL for the PDF
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      // Extract filename from Content-Disposition header or use default
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'label.pdf';
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      }

      // Trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the blob URL
      window.URL.revokeObjectURL(url);

      // Call success callback with the blob URL for preview
      if (onSuccess) {
        onSuccess(url);
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error?.message ||
        'Failed to generate label. Please try again.';
      
      setError(errorMessage);
      
      if (onError) {
        onError(errorMessage);
      }
      
      console.error('Label generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleGenerateAndDownload}
        disabled={disabled || isGenerating}
        className={`
          inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md
          shadow-sm text-white bg-green-600 hover:bg-green-700 
          focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-colors duration-200
          ${className}
        `}
      >
        {isGenerating ? (
          <>
            <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
            Generating Label...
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
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Download Label
          </>
        )}
      </button>

      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
};

export default DownloadButton;
