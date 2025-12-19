# Error Handling and User Feedback Guide

This guide explains the error handling and user feedback system implemented in the Food Export Compliance Service frontend.

## Components

### 1. ErrorBoundary

A React error boundary component that catches JavaScript errors anywhere in the component tree.

**Usage:**
```tsx
import ErrorBoundary from './components/ErrorBoundary';

<ErrorBoundary>
  <YourApp />
</ErrorBoundary>
```

**Features:**
- Catches unhandled errors in React components
- Displays user-friendly error message
- Shows error details in development mode
- Provides "Try Again" and "Go Home" buttons

### 2. Toast Notifications

A context-based toast notification system for displaying success, error, warning, and info messages.

**Usage:**
```tsx
import { useToast } from '../contexts/ToastContext';

const MyComponent = () => {
  const toast = useToast();

  const handleAction = async () => {
    try {
      await someAsyncOperation();
      toast.success('Operation completed successfully!');
    } catch (error) {
      toast.error('Operation failed. Please try again.');
    }
  };
};
```

**Available Methods:**
- `toast.success(message, duration?)` - Green success toast
- `toast.error(message, duration?)` - Red error toast
- `toast.warning(message, duration?)` - Yellow warning toast
- `toast.info(message, duration?)` - Blue info toast
- `toast.showToast(message, type, duration?)` - Generic toast

**Default Duration:** 5000ms (5 seconds)

### 3. LoadingSpinner

Reusable loading spinner component with multiple sizes and colors.

**Usage:**
```tsx
import LoadingSpinner, { ButtonSpinner } from '../components/LoadingSpinner';

// Full-screen loading
<LoadingSpinner size="lg" text="Loading..." fullScreen />

// Inline loading
<LoadingSpinner size="md" color="blue" />

// Button spinner
<button disabled={isLoading}>
  {isLoading && <ButtonSpinner />}
  Submit
</button>
```

**Props:**
- `size`: 'sm' | 'md' | 'lg' | 'xl'
- `color`: 'blue' | 'white' | 'gray'
- `text`: Optional loading text
- `fullScreen`: Boolean for full-screen overlay

### 4. ErrorRetry

Component for displaying errors with a retry button.

**Usage:**
```tsx
import ErrorRetry from '../components/ErrorRetry';

{error && (
  <ErrorRetry
    error={error}
    onRetry={handleRetry}
    isRetrying={isLoading}
  />
)}
```

### 5. Error Handling Utilities

Utility functions for consistent error handling across the application.

**Usage:**
```tsx
import { 
  getErrorMessage, 
  isNetworkError, 
  isAuthError,
  retryWithBackoff 
} from '../utils/errorHandling';

try {
  await someOperation();
} catch (error) {
  const message = getErrorMessage(error);
  toast.error(message);
  
  if (isNetworkError(error)) {
    // Handle network error
  }
}
```

**Available Functions:**
- `getErrorMessage(error)` - Extract user-friendly message from any error type
- `isNetworkError(error)` - Check if error is a network error
- `isAuthError(error)` - Check if error is 401/403
- `isValidationError(error)` - Check if error is 400/422
- `retryWithBackoff(operation, maxRetries, baseDelay)` - Retry with exponential backoff
- `formatValidationErrors(error)` - Extract validation error details

### 6. useAsyncOperation Hook

Custom hook for handling async operations with loading, error states, and toast notifications.

**Usage:**
```tsx
import { useAsyncOperation } from '../hooks/useAsyncOperation';

const MyComponent = () => {
  const { execute, isLoading, error } = useAsyncOperation(
    async (productId) => {
      return await api.deleteProduct(productId);
    },
    {
      successMessage: 'Product deleted successfully!',
      errorMessage: 'Failed to delete product',
      showSuccessToast: true,
      showErrorToast: true,
      retryOnFailure: false,
    }
  );

  const handleDelete = async (id) => {
    await execute(id);
  };
};
```

**Options:**
- `onSuccess`: Callback on success
- `onError`: Callback on error
- `successMessage`: Toast message on success
- `errorMessage`: Custom error message
- `showSuccessToast`: Show success toast (default: true)
- `showErrorToast`: Show error toast (default: true)
- `retryOnFailure`: Enable automatic retry (default: false)
- `maxRetries`: Max retry attempts (default: 3)

## Best Practices

### 1. Always Use Toast for User Feedback

Replace inline error/success messages with toast notifications:

**Before:**
```tsx
const [error, setError] = useState('');
const [success, setSuccess] = useState('');

// In JSX
{error && <div className="error">{error}</div>}
{success && <div className="success">{success}</div>}
```

**After:**
```tsx
const toast = useToast();

try {
  await operation();
  toast.success('Success!');
} catch (error) {
  toast.error(getErrorMessage(error));
}
```

### 2. Use Loading Spinners for Async Operations

Always show loading state during async operations:

```tsx
const [isLoading, setIsLoading] = useState(false);

<button disabled={isLoading}>
  {isLoading && <ButtonSpinner />}
  {isLoading ? 'Saving...' : 'Save'}
</button>
```

### 3. Handle Network Errors with Retry

For data fetching, provide retry functionality:

```tsx
const [fetchError, setFetchError] = useState(null);

{fetchError ? (
  <ErrorRetry
    error={fetchError}
    onRetry={fetchData}
    isRetrying={isLoading}
  />
) : (
  <DataDisplay data={data} />
)}
```

### 4. Use getErrorMessage for Consistent Error Messages

Always extract error messages using the utility:

```tsx
import { getErrorMessage } from '../utils/errorHandling';

try {
  await operation();
} catch (error) {
  const message = getErrorMessage(error);
  toast.error(message);
}
```

### 5. Form Validation Errors

Display validation errors inline with form fields:

```tsx
{errors.email && (
  <p className="mt-1 text-sm text-red-600">
    {errors.email.message}
  </p>
)}
```

## HTTP Status Code Handling

The error handling system automatically provides user-friendly messages for common HTTP status codes:

- **400**: Invalid request
- **401**: Session expired (auto-redirects to login)
- **403**: Permission denied
- **404**: Resource not found
- **409**: Conflict with existing data
- **422**: Data validation failed
- **429**: Rate limit exceeded
- **500**: Server error
- **502/503**: Service unavailable
- **504**: Request timeout

## Network Error Handling

The axios instance automatically retries network errors (no response from server) up to 2 times with exponential backoff.

## Authentication Error Handling

401 errors automatically trigger token refresh. If refresh fails, the user is redirected to the login page.

## Examples

### Example 1: Simple Form Submission

```tsx
const handleSubmit = async (data) => {
  setIsLoading(true);
  
  try {
    await api.saveProduct(data);
    toast.success('Product saved successfully!');
    navigate('/products');
  } catch (error) {
    toast.error(getErrorMessage(error));
  } finally {
    setIsLoading(false);
  }
};
```

### Example 2: Data Fetching with Retry

```tsx
const [data, setData] = useState([]);
const [isLoading, setIsLoading] = useState(true);
const [error, setError] = useState(null);

const fetchData = async () => {
  try {
    setIsLoading(true);
    setError(null);
    const response = await api.getData();
    setData(response.data);
  } catch (err) {
    setError(getErrorMessage(err));
  } finally {
    setIsLoading(false);
  }
};

// In JSX
{isLoading ? (
  <LoadingSpinner text="Loading data..." />
) : error ? (
  <ErrorRetry error={error} onRetry={fetchData} isRetrying={isLoading} />
) : (
  <DataList data={data} />
)}
```

### Example 3: Using useAsyncOperation Hook

```tsx
const { execute: deleteProduct, isLoading } = useAsyncOperation(
  async (id) => await api.deleteProduct(id),
  {
    successMessage: 'Product deleted!',
    onSuccess: () => {
      // Refresh list
      fetchProducts();
    },
  }
);

<button onClick={() => deleteProduct(productId)} disabled={isLoading}>
  {isLoading ? 'Deleting...' : 'Delete'}
</button>
```

## Testing

When testing components that use error handling:

1. Mock the toast context
2. Test error states
3. Verify loading states
4. Test retry functionality

```tsx
import { ToastProvider } from '../contexts/ToastContext';

const wrapper = ({ children }) => (
  <ToastProvider>{children}</ToastProvider>
);

test('shows error toast on failure', async () => {
  // Test implementation
});
```
