import React, { useState, useEffect, createContext, useContext } from "react";
import { createPortal } from "react-dom";

// Toast上下文
const ToastContext = createContext();

// Toast类型
export const ToastTypes = {
  SUCCESS: "success",
  ERROR: "error",
  WARNING: "warning",
  INFO: "info",
};

// 单个Toast组件
const ToastItem = ({ toast, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  useEffect(() => {
    // 显示动画
    const showTimer = setTimeout(() => setIsVisible(true), 10);

    // 自动移除
    const removeTimer = setTimeout(() => {
      handleRemove();
    }, toast.duration || 5000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  const handleRemove = () => {
    setIsRemoving(true);
    setTimeout(() => {
      onRemove(toast.id);
      if (toast.onClose) {
        toast.onClose();
      }
    }, 300);
  };

  const getToastStyles = () => {
    const baseStyles =
      "flex items-center p-4 mb-3 rounded-lg shadow-lg transition-all duration-300 transform";
    const visibilityStyles =
      isVisible && !isRemoving
        ? "translate-x-0 opacity-100"
        : "translate-x-full opacity-0";

    const typeStyles = {
      [ToastTypes.SUCCESS]:
        "bg-green-50 border-l-4 border-green-400 text-green-800",
      [ToastTypes.ERROR]: "bg-red-50 border-l-4 border-red-400 text-red-800",
      [ToastTypes.WARNING]:
        "bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800",
      [ToastTypes.INFO]: "bg-blue-50 border-l-4 border-blue-400 text-blue-800",
    };

    return `${baseStyles} ${visibilityStyles} ${
      typeStyles[toast.type] || typeStyles[ToastTypes.INFO]
    }`;
  };

  const getIcon = () => {
    const iconProps = {
      className: "h-5 w-5 mr-3 flex-shrink-0",
      fill: "none",
      viewBox: "0 0 24 24",
      stroke: "currentColor",
    };

    switch (toast.type) {
      case ToastTypes.SUCCESS:
        return (
          <svg {...iconProps}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
      case ToastTypes.ERROR:
        return (
          <svg {...iconProps}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        );
      case ToastTypes.WARNING:
        return (
          <svg {...iconProps}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        );
      case ToastTypes.INFO:
      default:
        return (
          <svg {...iconProps}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
    }
  };

  return (
    <div className={getToastStyles()}>
      {getIcon()}
      <div className="flex-1">
        <div className="font-medium">{toast.message}</div>
        {toast.details && (
          <div className="text-sm mt-1 opacity-75">{toast.details}</div>
        )}
      </div>
      <button
        onClick={handleRemove}
        className="ml-3 flex-shrink-0 text-current opacity-50 hover:opacity-75"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
};

// Toast容器组件
const ToastContainer = ({ toasts, onRemove }) => {
  if (toasts.length === 0) return null;

  return createPortal(
    <div className="fixed top-4 right-4 z-50 max-w-sm w-full">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>,
    document.body
  );
};

// Toast Provider组件
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = (toast) => {
    const id = Date.now() + Math.random();
    const newToast = {
      id,
      type: ToastTypes.INFO,
      duration: 5000,
      ...toast,
    };

    setToasts((prev) => [...prev, newToast]);
    return id;
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const clearAllToasts = () => {
    setToasts([]);
  };

  // 便捷方法
  const showSuccess = (message, options = {}) => {
    return addToast({ ...options, type: ToastTypes.SUCCESS, message });
  };

  const showError = (message, options = {}) => {
    return addToast({
      ...options,
      type: ToastTypes.ERROR,
      message,
      duration: 7000,
    });
  };

  const showWarning = (message, options = {}) => {
    return addToast({ ...options, type: ToastTypes.WARNING, message });
  };

  const showInfo = (message, options = {}) => {
    return addToast({ ...options, type: ToastTypes.INFO, message });
  };

  const contextValue = {
    toasts,
    addToast,
    removeToast,
    clearAllToasts,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };

  // 设置全局showToast函数
  useEffect(() => {
    window.showToast = addToast;
    return () => {
      delete window.showToast;
    };
  }, []);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
};

// Hook for using toast
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

// 高阶组件
export const withToast = (Component) => {
  return (props) => {
    const toast = useToast();
    return <Component {...props} toast={toast} />;
  };
};

export default ToastProvider;
