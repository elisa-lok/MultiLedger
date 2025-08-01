import React, { Suspense, lazy } from "react";
import { logger } from "./logger";

// 加载状态组件
const LoadingSpinner = ({ message = "加载中..." }) => (
  <div className="flex items-center justify-center p-8">
    <div className="flex flex-col items-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <p className="mt-2 text-sm text-gray-600">{message}</p>
    </div>
  </div>
);

// 页面级加载组件
const PageLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="flex flex-col items-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      <p className="mt-4 text-lg text-gray-700">页面加载中...</p>
    </div>
  </div>
);

// 组件级加载组件
const ComponentLoading = ({ name }) => (
  <div className="flex items-center justify-center p-4 bg-gray-50 rounded-lg">
    <div className="flex items-center">
      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
      <span className="ml-2 text-sm text-gray-600">
        {name ? `加载 ${name}...` : "加载组件..."}
      </span>
    </div>
  </div>
);

// 错误回退组件
const ErrorFallback = ({ error, retry, componentName }) => (
  <div className="flex items-center justify-center p-8 bg-red-50 rounded-lg">
    <div className="text-center">
      <svg
        className="mx-auto h-12 w-12 text-red-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z"
        />
      </svg>
      <h3 className="mt-2 text-sm font-medium text-red-800">
        {componentName ? `${componentName} 加载失败` : "组件加载失败"}
      </h3>
      <p className="mt-1 text-sm text-red-600">
        {error?.message || "加载过程中出现错误"}
      </p>
      {retry && (
        <button
          onClick={retry}
          className="mt-3 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          重试
        </button>
      )}
    </div>
  </div>
);

// 懒加载高阶组件
export const withLazyLoading = (importFunc, options = {}) => {
  const {
    fallback = <LoadingSpinner />,
    errorFallback,
    componentName,
    preload = false,
    retryCount = 3,
    retryDelay = 1000,
  } = options;

  // 创建懒加载组件
  const LazyComponent = lazy(() => {
    let retries = 0;

    const loadWithRetry = async () => {
      try {
        logger.debug("Loading component", { componentName });
        const startTime = performance.now();

        const module = await importFunc();

        const loadTime = performance.now() - startTime;
        logger.info("Component loaded successfully", {
          componentName,
          loadTime: `${loadTime.toFixed(2)}ms`,
        });

        return module;
      } catch (error) {
        retries++;
        logger.error(
          "Component load failed",
          {
            componentName,
            attempt: retries,
            error: error.message,
          },
          error
        );

        if (retries < retryCount) {
          logger.info("Retrying component load", {
            componentName,
            attempt: retries + 1,
            delay: retryDelay,
          });

          await new Promise((resolve) => setTimeout(resolve, retryDelay));
          return loadWithRetry();
        }

        throw error;
      }
    };

    return loadWithRetry();
  });

  // 预加载功能
  if (preload) {
    const preloadTimer = setTimeout(() => {
      LazyComponent.preload?.();
    }, 100);

    // 清理定时器
    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", () => {
        clearTimeout(preloadTimer);
      });
    }
  }

  // 包装组件
  const WrappedComponent = (props) => (
    <Suspense fallback={fallback}>
      <LazyComponent {...props} />
    </Suspense>
  );

  // 添加预加载方法
  WrappedComponent.preload = LazyComponent.preload;
  WrappedComponent.displayName = `LazyLoaded(${componentName || "Component"})`;

  return WrappedComponent;
};

// 页面懒加载
export const lazyPage = (importFunc, pageName) => {
  return withLazyLoading(importFunc, {
    fallback: <PageLoading />,
    componentName: pageName,
    errorFallback: (error, retry) => (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <ErrorFallback error={error} retry={retry} componentName={pageName} />
      </div>
    ),
  });
};

// 组件懒加载
export const lazyComponent = (importFunc, componentName) => {
  return withLazyLoading(importFunc, {
    fallback: <ComponentLoading name={componentName} />,
    componentName,
    errorFallback: (error, retry) => (
      <ErrorFallback
        error={error}
        retry={retry}
        componentName={componentName}
      />
    ),
  });
};

// 路由懒加载
export const lazyRoute = (importFunc, routeName) => {
  return withLazyLoading(importFunc, {
    fallback: <PageLoading />,
    componentName: `Route:${routeName}`,
    preload: true,
  });
};

// 预加载管理器
class PreloadManager {
  constructor() {
    this.preloadQueue = [];
    this.preloadedComponents = new Set();
    this.isPreloading = false;
  }

  // 添加到预加载队列
  add(component, priority = 0) {
    if (this.preloadedComponents.has(component)) {
      return;
    }

    this.preloadQueue.push({ component, priority });
    this.preloadQueue.sort((a, b) => b.priority - a.priority);

    this.processQueue();
  }

  // 处理预加载队列
  async processQueue() {
    if (this.isPreloading || this.preloadQueue.length === 0) {
      return;
    }

    this.isPreloading = true;

    while (this.preloadQueue.length > 0) {
      const { component } = this.preloadQueue.shift();

      try {
        if (component.preload && !this.preloadedComponents.has(component)) {
          logger.debug("Preloading component", {
            component: component.displayName,
          });
          await component.preload();
          this.preloadedComponents.add(component);
        }
      } catch (error) {
        logger.error(
          "Preload failed",
          {
            component: component.displayName,
            error: error.message,
          },
          error
        );
      }

      // 避免阻塞主线程
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    this.isPreloading = false;
  }

  // 预加载多个组件
  preloadComponents(components) {
    components.forEach((component, index) => {
      this.add(component, components.length - index);
    });
  }

  // 清空队列
  clear() {
    this.preloadQueue = [];
    this.preloadedComponents.clear();
  }
}

// 全局预加载管理器
export const preloadManager = new PreloadManager();

// 路由预加载Hook
export const useRoutePreload = (routes) => {
  React.useEffect(() => {
    // 在空闲时预加载路由
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(() => {
        preloadManager.preloadComponents(routes);
      });
    } else {
      setTimeout(() => {
        preloadManager.preloadComponents(routes);
      }, 1000);
    }
  }, [routes]);
};

// 鼠标悬停预加载Hook
export const useHoverPreload = (component) => {
  const handleMouseEnter = React.useCallback(() => {
    preloadManager.add(component, 10);
  }, [component]);

  return { onMouseEnter: handleMouseEnter };
};

// 可见性预加载Hook
export const useVisibilityPreload = (component, threshold = 0.1) => {
  const ref = React.useRef();

  React.useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            preloadManager.add(component, 5);
            observer.unobserve(element);
          }
        });
      },
      { threshold }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [component, threshold]);

  return ref;
};

// 性能监控
export const performanceMonitor = {
  // 监控组件加载时间
  measureComponentLoad: (componentName, loadFunction) => {
    return async (...args) => {
      const startTime = performance.now();

      try {
        const result = await loadFunction(...args);
        const loadTime = performance.now() - startTime;

        logger.info("Component load performance", {
          component: componentName,
          loadTime: `${loadTime.toFixed(2)}ms`,
          success: true,
        });

        return result;
      } catch (error) {
        const loadTime = performance.now() - startTime;

        logger.error(
          "Component load performance",
          {
            component: componentName,
            loadTime: `${loadTime.toFixed(2)}ms`,
            success: false,
            error: error.message,
          },
          error
        );

        throw error;
      }
    };
  },

  // 监控包大小
  measureBundleSize: (bundleName, importFunction) => {
    return async () => {
      const startTime = performance.now();
      const startMemory = performance.memory?.usedJSHeapSize || 0;

      const module = await importFunction();

      const loadTime = performance.now() - startTime;
      const endMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryIncrease = endMemory - startMemory;

      logger.info("Bundle load metrics", {
        bundle: bundleName,
        loadTime: `${loadTime.toFixed(2)}ms`,
        memoryIncrease: `${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`,
      });

      return module;
    };
  },
};

// 导出默认配置
export default {
  withLazyLoading,
  lazyPage,
  lazyComponent,
  lazyRoute,
  preloadManager,
  performanceMonitor,
};
