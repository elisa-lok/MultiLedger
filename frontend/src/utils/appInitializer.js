// 应用初始化器 - 整合所有性能优化和监控

import React, { useState, useEffect } from "react";
import "../i18n"; // 初始化国际化

// 应用配置
const APP_CONFIG = {
  // 日志配置
  logging: {
    level: process.env.NODE_ENV === "development" ? "DEBUG" : "INFO",
    enableConsole: true,
    enableRemote: process.env.NODE_ENV === "production",
    enableStackTrace: process.env.NODE_ENV === "development",
  },

  // 性能监控配置
  performance: {
    enabled: true,
    reportInterval: 30000, // 30秒
    observeWebVitals: true,
  },

  // 错误处理配置
  errorHandling: {
    enableGlobalHandler: true,
    enableReporting: process.env.NODE_ENV === "production",
    maxRetries: 3,
  },
};

// 应用初始化器类
class AppInitializer {
  constructor() {
    this.initialized = false;
    this.initPromise = null;
  }

  // 初始化应用
  async initialize() {
    if (this.initialized) {
      return;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._doInitialize();
    await this.initPromise;

    this.initialized = true;
    return this.initPromise;
  }

  // 执行初始化
  async _doInitialize() {
    console.log("🚀 Initializing Multi-Currency Accounting App...");

    try {
      // 1. 初始化日志系统
      await this._initializeLogging();

      // 2. 初始化错误处理
      await this._initializeErrorHandling();

      // 3. 初始化性能监控
      await this._initializePerformanceMonitoring();

      // 4. 初始化国际化
      await this._initializeI18n();

      // 5. 设置应用级监听器
      await this._setupAppListeners();

      console.log("✅ App initialization completed successfully");
    } catch (error) {
      console.error("❌ App initialization failed:", error);
      throw error;
    }
  }

  // 初始化日志系统
  async _initializeLogging() {
    console.log("📝 Initializing logging system...");

    // 简单的日志初始化
    if (APP_CONFIG.logging.enableConsole) {
      console.log("Console logging enabled");
    }
  }

  // 初始化错误处理
  async _initializeErrorHandling() {
    console.log("🛡️ Initializing error handling...");

    if (APP_CONFIG.errorHandling.enableGlobalHandler) {
      // 设置全局错误监听器
      window.addEventListener("error", (event) => {
        console.error("Global error caught:", event.error);
      });

      window.addEventListener("unhandledrejection", (event) => {
        console.error("Unhandled promise rejection:", event.reason);
      });
    }
  }

  // 初始化性能监控
  async _initializePerformanceMonitoring() {
    console.log("📊 Initializing performance monitoring...");

    // 监控应用启动性能
    if (window.performance && window.performance.mark) {
      window.performance.mark("app-init-start");
    }
  }

  // 初始化国际化
  async _initializeI18n() {
    console.log("🌐 Initializing internationalization...");

    // i18n 已经在导入时初始化，这里可以添加额外的配置
    console.log("i18n initialized successfully");
  }

  // 设置应用级监听器
  async _setupAppListeners() {
    console.log("👂 Setting up app listeners...");

    // 页面可见性变化监听
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        console.log("App went to background");
      } else {
        console.log("App came to foreground");
      }
    });

    // 网络状态监听
    if ("onLine" in navigator) {
      window.addEventListener("online", () => {
        console.log("App came online");
      });

      window.addEventListener("offline", () => {
        console.log("App went offline");
      });
    }

    // 应用启动完成标记
    if (window.performance && window.performance.mark) {
      window.performance.mark("app-init-end");
      window.performance.measure(
        "app-init-duration",
        "app-init-start",
        "app-init-end"
      );
    }
  }

  // 获取应用状态
  getAppStatus() {
    return {
      initialized: this.initialized,
      config: APP_CONFIG,
      timestamp: new Date().toISOString(),
    };
  }
}

// 创建全局初始化器实例
export const appInitializer = new AppInitializer();

// 便捷初始化函数
export const initializeApp = () => {
  return appInitializer.initialize();
};

// React Hook for app initialization
export const useAppInitialization = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
        await appInitializer.initialize();
        setIsInitialized(true);
      } catch (err) {
        setError(err);
        console.error("App initialization failed:", err);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, []);

  return {
    isInitialized,
    isLoading,
    error,
    status: appInitializer.getAppStatus(),
  };
};

// 应用启动组件
export const AppBootstrap = ({ children, fallback }) => {
  const { isInitialized, isLoading, error } = useAppInitialization();

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-800 mb-4">应用启动失败</h1>
          <p className="text-red-600 mb-4">{error.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !isInitialized) {
    return (
      fallback || (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-lg text-gray-700">应用启动中...</p>
          </div>
        </div>
      )
    );
  }

  return children;
};

export default {
  appInitializer,
  initializeApp,
  useAppInitialization,
  AppBootstrap,
  APP_CONFIG,
};
