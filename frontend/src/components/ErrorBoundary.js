import React from 'react';
import { globalErrorHandler } from '../utils/errorHandler';

// 错误显示组件
const ErrorDisplay = ({ error, errorInfo, onRetry, onReport }) => {
  const isDevelopment = process.env.NODE_ENV === 'development';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6">
        <div className="flex items-center mb-4">
          <div className="flex-shrink-0">
            <svg className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-lg font-medium text-gray-900">
              应用程序出现错误
            </h3>
          </div>
        </div>

        <div className="mb-4">
          <p className="text-sm text-gray-600">
            很抱歉，应用程序遇到了一个意外错误。我们已经记录了这个问题，并会尽快修复。
          </p>
        </div>

        {isDevelopment && error && (
          <div className="mb-4">
            <details className="bg-gray-100 rounded p-3">
              <summary className="cursor-pointer text-sm font-medium text-gray-700 mb-2">
                错误详情 (开发模式)
              </summary>
              <div className="text-xs text-gray-600 font-mono whitespace-pre-wrap">
                {error.toString()}
                {errorInfo && errorInfo.componentStack}
              </div>
            </details>
          </div>
        )}

        <div className="flex space-x-3">
          <button
            onClick={onRetry}
            className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            重试
          </button>
          <button
            onClick={onReport}
            className="flex-1 bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            报告问题
          </button>
        </div>

        <div className="mt-4 text-center">
          <button
            onClick={() => window.location.reload()}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            刷新页面
          </button>
        </div>
      </div>
    </div>
  );
};

// 主错误边界组件
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      hasBeenReported: false 
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error,
      errorInfo
    });

    // 处理错误
    globalErrorHandler.handleError(error);
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      hasBeenReported: false
    });
  };

  handleReport = async () => {
    if (this.state.hasBeenReported) {
      return;
    }

    try {
      const errorReport = {
        type: 'component_error',
        message: this.state.error?.message || 'Component error',
        stack: this.state.error?.stack,
        componentStack: this.state.errorInfo?.componentStack,
        component: this.props.name || 'Unknown',
        url: window.location.href,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString()
      };

      await fetch('/api/errors/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(errorReport)
      });

      this.setState({ hasBeenReported: true });
      
      // 显示成功消息
      if (window.showToast) {
        window.showToast({
          type: 'success',
          message: '问题报告已发送，感谢您的反馈！'
        });
      }
    } catch (error) {
      console.error('Failed to report error:', error);
      
      if (window.showToast) {
        window.showToast({
          type: 'error',
          message: '报告发送失败，请稍后重试'
        });
      }
    }
  };

  render() {
    if (this.state.hasError) {
      // 如果提供了自定义fallback，使用它
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.state.errorInfo, {
          onRetry: this.handleRetry,
          onReport: this.handleReport
        });
      }

      // 使用默认错误显示
      return (
        <ErrorDisplay
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          onRetry={this.handleRetry}
          onReport={this.handleReport}
        />
      );
    }

    return this.props.children;
  }
}

// 页面级错误边界
export const PageErrorBoundary = ({ children, pageName }) => (
  <ErrorBoundary name={`Page:${pageName}`}>
    {children}
  </ErrorBoundary>
);

// 组件级错误边界
export const ComponentErrorBoundary = ({ children, componentName, fallback }) => (
  <ErrorBoundary 
    name={`Component:${componentName}`}
    fallback={fallback || ((error, errorInfo, actions) => (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">
              组件加载失败
            </h3>
            <div className="mt-2 text-sm text-red-700">
              <p>{componentName} 组件出现错误，请尝试刷新页面。</p>
            </div>
            <div className="mt-3">
              <button
                onClick={actions.onRetry}
                className="bg-red-100 text-red-800 px-3 py-1 rounded text-sm hover:bg-red-200"
              >
                重试
              </button>
            </div>
          </div>
        </div>
      </div>
    ))}
  >
    {children}
  </ErrorBoundary>
);

export default ErrorBoundary;