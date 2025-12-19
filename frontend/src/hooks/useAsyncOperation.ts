import { useState, useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';
import { getErrorMessage, retryWithBackoff } from '../utils/errorHandling';

interface UseAsyncOperationOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: unknown) => void;
  successMessage?: string;
  errorMessage?: string;
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  retryOnFailure?: boolean;
  maxRetries?: number;
}

interface UseAsyncOperationReturn<T> {
  execute: (...args: any[]) => Promise<T | undefined>;
  isLoading: boolean;
  error: string | null;
  data: T | null;
  reset: () => void;
}

/**
 * Hook for handling async operations with loading, error states, and toast notifications
 */
export const useAsyncOperation = <T = any>(
  operation: (...args: any[]) => Promise<T>,
  options: UseAsyncOperationOptions = {}
): UseAsyncOperationReturn<T> => {
  const {
    onSuccess,
    onError,
    successMessage,
    errorMessage,
    showSuccessToast = true,
    showErrorToast = true,
    retryOnFailure = false,
    maxRetries = 3,
  } = options;

  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<T | null>(null);

  const execute = useCallback(
    async (...args: any[]): Promise<T | undefined> => {
      setIsLoading(true);
      setError(null);

      try {
        let result: T;

        if (retryOnFailure) {
          result = await retryWithBackoff(() => operation(...args), maxRetries);
        } else {
          result = await operation(...args);
        }

        setData(result);

        if (showSuccessToast && successMessage) {
          toast.success(successMessage);
        }

        if (onSuccess) {
          onSuccess(result);
        }

        return result;
      } catch (err) {
        const errorMsg = errorMessage || getErrorMessage(err);
        setError(errorMsg);

        if (showErrorToast) {
          toast.error(errorMsg);
        }

        if (onError) {
          onError(err);
        }

        return undefined;
      } finally {
        setIsLoading(false);
      }
    },
    [operation, onSuccess, onError, successMessage, errorMessage, showSuccessToast, showErrorToast, retryOnFailure, maxRetries, toast]
  );

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    execute,
    isLoading,
    error,
    data,
    reset,
  };
};
