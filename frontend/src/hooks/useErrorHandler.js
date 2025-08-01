import { useState, useCallback } from 'react';
import { globalErrorHandler } from '../utils/errorHandler';

// React Hook for error handling
export const useErrorHandler = () => {
  const [errors, setErrors] = useState([]);

  const addError = useCallback((error) => {
    const errorId = globalErrorHandler.generateErrorId();
    const errorWithId = { ...error, id: errorId };
    setErrors((prev) => [...prev, errorWithId]);
    globalErrorHandler.handleError(error);
  }, []);

  const removeError = useCallback((errorId) => {
    setErrors((prev) => prev.filter((error) => error.id !== errorId));
  }, []);

  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const handleAsyncError = useCallback(
    async (asyncFunction) => {
      try {
        return await asyncFunction();
      } catch (error) {
        addError(error);
        throw error;
      }
    },
    [addError]
  );

  return {
    errors,
    addError,
    removeError,
    clearErrors,
    handleAsyncError,
  };
};

export default useErrorHandler;