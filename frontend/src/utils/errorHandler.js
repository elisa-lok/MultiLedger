// 前端错误处理工具

// 错误类型枚举
export const ErrorTypes = {
  NETWORK_ERROR: "NETWORK_ERROR",
  API_ERROR: "API_ERROR",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  AUTHENTICATION_ERROR: "AUTHENTICATION_ERROR",
  AUTHORIZATION_ERROR: "AUTHORIZATION_ERROR",
  NOT_FOUND_ERROR: "NOT_FOUND_ERROR",
  SERVER_ERROR: "SERVER_ERROR",
  CLIENT_ERROR: "CLIENT_ERROR",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
};

// 自定义错误类
export class AppError extends Error {
  constructor(
    message,
    type = ErrorTypes.UNKNOWN_ERROR,
    code = null,
    details = null
  ) {
    super(message);
    this.name = "AppError";
    this.type = type;
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

// 网络错误类
export class NetworkError extends AppError {
  constructor(message, details = null) {
    super(message, ErrorTypes.NETWORK_ERROR, "NETWORK_ERROR", details);
    this.name = "NetworkError";
  }
}

// API错误类
export class APIError extends AppError {
  constructor(message, statusCode, code = null, details = null) {
    super(message, ErrorTypes.API_ERROR, code, details);
    this.name = "APIError";
    this.statusCode = statusCode;
  }
}

// 验证错误类
export class ValidationError extends AppError {
  constructor(message, fields = {}) {
    super(message, ErrorTypes.VALIDATION_ERROR, "VALIDATION_ERROR", fields);
    this.name = "ValidationError";
    this.fields = fields;
  }
}

// 错误处理器类
export class ErrorHandler {
  constructor() {
    this.errorListeners = [];
    this.setupGlobalErrorHandlers();
  }

  // 设置全局错误处理器
  setupGlobalErrorHandlers() {
    // 处理未捕获的Promise拒绝
    window.addEventListener("unhandledrejection", (event) => {
      console.error("Unhandled promise rejection:", event.reason);
      this.handleError(
        new AppError(
          "Unhandled promise rejection",
          ErrorTypes.UNKNOWN_ERROR,
          "UNHANDLED_REJECTION",
          event.reason
        )
      );
      event.preventDefault();
    });

    // 处理全局JavaScript错误
    window.addEventListener("error", (event) => {
      console.error("Global error:", event.error);
      this.handleError(
        new AppError(event.message, ErrorTypes.UNKNOWN_ERROR, "GLOBAL_ERROR", {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack,
        })
      );
    });
  }

  // 添加错误监听器
  addErrorListener(listener) {
    this.errorListeners.push(listener);
  }

  // 移除错误监听器
  removeErrorListener(listener) {
    const index = this.errorListeners.indexOf(listener);
    if (index > -1) {
      this.errorListeners.splice(index, 1);
    }
  }

  // 处理错误
  handleError(error) {
    // 通知所有监听器
    this.errorListeners.forEach((listener) => {
      try {
        listener(error);
      } catch (listenerError) {
        console.error("Error in error listener:", listenerError);
      }
    });

    // 发送错误报告
    this.reportError(error);
  }

  // 报告错误到服务器
  async reportError(error) {
    try {
      const errorReport = {
        id: this.generateErrorId(),
        message: error.message,
        type: error.type || ErrorTypes.UNKNOWN_ERROR,
        code: error.code,
        details: error.details,
        stack: error.stack,
        timestamp: error.timestamp || new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
        userId: localStorage.getItem("userId") || "anonymous",
        sessionId: sessionStorage.getItem("sessionId") || this.getSessionId(),
      };

      await fetch("/api/errors/report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(errorReport),
      });
    } catch (reportError) {
      console.error("Failed to report error:", reportError);
    }
  }

  // 生成错误ID
  generateErrorId() {
    return `error_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  // 获取会话ID
  getSessionId() {
    let sessionId = sessionStorage.getItem("sessionId");
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 11)}`;
      sessionStorage.setItem("sessionId", sessionId);
    }
    return sessionId;
  }
}

// 创建全局错误处理器实例
export const globalErrorHandler = new ErrorHandler();

// HTTP错误处理器
export const handleHTTPError = (response, data = null) => {
  const { status, statusText } = response;

  let errorType;
  let message = data?.message || statusText || "Unknown error";

  if (status >= 500) {
    errorType = ErrorTypes.SERVER_ERROR;
  } else if (status === 404) {
    errorType = ErrorTypes.NOT_FOUND_ERROR;
  } else if (status === 401) {
    errorType = ErrorTypes.AUTHENTICATION_ERROR;
  } else if (status === 403) {
    errorType = ErrorTypes.AUTHORIZATION_ERROR;
  } else if (status >= 400) {
    errorType = ErrorTypes.CLIENT_ERROR;
  } else {
    errorType = ErrorTypes.UNKNOWN_ERROR;
  }

  const error = new APIError(message, status, data?.code, data?.details);
  globalErrorHandler.handleError(error);
  return error;
};

// 网络错误处理器
export const handleNetworkError = (error) => {
  const networkError = new NetworkError("Network connection failed", {
    originalError: error.message,
    stack: error.stack,
  });
  globalErrorHandler.handleError(networkError);
  return networkError;
};

// 验证错误处理器
export const handleValidationError = (message, fields = {}) => {
  const validationError = new ValidationError(message, fields);
  globalErrorHandler.handleError(validationError);
  return validationError;
};

// 异步操作错误处理装饰器
export const withErrorHandling = (asyncFunction) => {
  return async (...args) => {
    try {
      return await asyncFunction(...args);
    } catch (error) {
      if (error instanceof AppError) {
        globalErrorHandler.handleError(error);
      } else {
        const appError = new AppError(
          error.message || "Unknown error occurred",
          ErrorTypes.UNKNOWN_ERROR,
          "ASYNC_ERROR",
          { originalError: error.message, stack: error.stack }
        );
        globalErrorHandler.handleError(appError);
      }
      throw error;
    }
  };
};

// React Hook 已移动到 src/hooks/useErrorHandler.js
// 如果需要使用错误处理 Hook，请导入：
// import { useErrorHandler } from '../hooks/useErrorHandler';

// 错误重试工具
export class RetryHandler {
  constructor(maxRetries = 3, baseDelay = 1000) {
    this.maxRetries = maxRetries;
    this.baseDelay = baseDelay;
  }

  async retry(asyncFunction, context = {}) {
    let lastError;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await asyncFunction();
      } catch (error) {
        lastError = error;

        if (attempt === this.maxRetries) {
          // 最后一次尝试失败，抛出错误
          const retryError = new AppError(
            `Operation failed after ${this.maxRetries + 1} attempts`,
            ErrorTypes.UNKNOWN_ERROR,
            "RETRY_EXHAUSTED",
            {
              originalError: error.message,
              attempts: attempt + 1,
              context,
            }
          );
          globalErrorHandler.handleError(retryError);
          throw retryError;
        }

        // 等待后重试
        const delay = this.baseDelay * Math.pow(2, attempt); // 指数退避
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
}

// 创建默认重试处理器
export const defaultRetryHandler = new RetryHandler();

// 错误消息本地化
export const ErrorMessages = {
  [ErrorTypes.NETWORK_ERROR]: "网络连接失败，请检查您的网络连接",
  [ErrorTypes.API_ERROR]: "API请求失败",
  [ErrorTypes.VALIDATION_ERROR]: "输入数据验证失败",
  [ErrorTypes.AUTHENTICATION_ERROR]: "身份验证失败，请重新登录",
  [ErrorTypes.AUTHORIZATION_ERROR]: "您没有权限执行此操作",
  [ErrorTypes.NOT_FOUND_ERROR]: "请求的资源不存在",
  [ErrorTypes.SERVER_ERROR]: "服务器内部错误，请稍后重试",
  [ErrorTypes.CLIENT_ERROR]: "请求错误",
  [ErrorTypes.UNKNOWN_ERROR]: "发生未知错误",
};

// 获取用户友好的错误消息
export const getUserFriendlyErrorMessage = (error) => {
  if (error instanceof AppError) {
    return ErrorMessages[error.type] || error.message;
  }
  return ErrorMessages[ErrorTypes.UNKNOWN_ERROR];
};

// 导出默认实例
export default globalErrorHandler;

// 表单验证错误处理
export const handleValidationErrors = (error) => {
  if (error.type === ErrorTypes.VALIDATION_ERROR && error.data?.error?.fields) {
    const validationErrors = {};
    Object.entries(error.data.error.fields).forEach(([field, message]) => {
      validationErrors[field] = message;
    });
    return validationErrors;
  }
  return {};
};

// 错误重试工具
export const withRetry = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError;
  
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (i === maxRetries) {
        throw error;
      }
      
      // 只对网络错误和服务器错误进行重试
      if (error.type !== ErrorTypes.NETWORK_ERROR && 
          error.type !== ErrorTypes.SERVER_ERROR) {
        throw error;
      }
      
      // 等待后重试
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
    }
  }
  
  throw lastError;
};

// 错误通知工具
export const showErrorNotification = (error, options = {}) => {
  const {
    duration = 5000,
    showDetails = false,
    onClose
  } = options;

  // 这里可以集成具体的通知库
  console.error('Error notification:', error);
  
  // 示例：使用toast通知
  if (window.showToast) {
    window.showToast({
      type: 'error',
      message: error.message,
      details: showDetails ? error.details : undefined,
      duration,
      onClose
    });
  }
};

// 错误报告工具
export const reportError = async (error, additionalInfo = {}) => {
  try {
    // 收集错误信息
    const errorReport = {
      ...error,
      userAgent: navigator.userAgent,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      userId: localStorage.getItem('userId'),
      sessionId: sessionStorage.getItem('sessionId'),
      ...additionalInfo
    };

    // 发送错误报告到服务器
    await fetch('/api/errors/report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(errorReport)
    });
  } catch (reportError) {
    console.error('Failed to report error:', reportError);
  }
};

// 设置全局错误监听器
globalErrorHandler.addErrorListener((error) => {
  // 显示错误通知
  showErrorNotification(error);
  
  // 报告严重错误
  if (error.type === ErrorTypes.SERVER_ERROR || 
      error.type === ErrorTypes.UNKNOWN_ERROR) {
    reportError(error);
  }
});