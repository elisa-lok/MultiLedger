// 前端性能监控工具

import { logger } from "./logger";

// 性能指标收集器
class PerformanceCollector {
  constructor() {
    this.metrics = new Map();
    this.observers = [];
    this.isEnabled = true;
    this.reportInterval = 30000; // 30秒
    this.reportTimer = null;

    this.init();
  }

  // 初始化性能监控
  init() {
    if (typeof window === "undefined") return;

    // 监听页面加载性能
    this.observePageLoad();

    // 监听资源加载性能
    this.observeResourceLoad();

    // 监听长任务
    this.observeLongTasks();

    // 监听内存使用
    this.observeMemoryUsage();

    // 监听网络状态
    this.observeNetworkStatus();

    // 启动定期报告
    this.startReporting();
  }

  // 监听页面加载性能
  observePageLoad() {
    if ("performance" in window && "getEntriesByType" in performance) {
      window.addEventListener("load", () => {
        setTimeout(() => {
          const navigation = performance.getEntriesByType("navigation")[0];
          if (navigation) {
            this.recordMetric("page_load", {
              dns_lookup:
                navigation.domainLookupEnd - navigation.domainLookupStart,
              tcp_connect: navigation.connectEnd - navigation.connectStart,
              request: navigation.responseStart - navigation.requestStart,
              response: navigation.responseEnd - navigation.responseStart,
              dom_parse:
                navigation.domContentLoadedEventEnd - navigation.responseEnd,
              load_complete:
                navigation.loadEventEnd - navigation.navigationStart,
              total_time: navigation.loadEventEnd - navigation.navigationStart,
            });
          }
        }, 0);
      });
    }
  }

  // 监听资源加载性能
  observeResourceLoad() {
    if ("PerformanceObserver" in window) {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.entryType === "resource") {
            this.recordMetric("resource_load", {
              name: entry.name,
              type: entry.initiatorType,
              size: entry.transferSize || 0,
              duration: entry.duration,
              start_time: entry.startTime,
            });
          }
        });
      });

      try {
        observer.observe({ entryTypes: ["resource"] });
        this.observers.push(observer);
      } catch (e) {
        logger.warn("Resource performance observer not supported", {}, e);
      }
    }
  }

  // 监听长任务
  observeLongTasks() {
    if ("PerformanceObserver" in window) {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.entryType === "longtask") {
            this.recordMetric("long_task", {
              duration: entry.duration,
              start_time: entry.startTime,
              attribution: entry.attribution,
            });

            logger.warn("Long task detected", {
              duration: `${entry.duration.toFixed(2)}ms`,
              start_time: entry.startTime,
            });
          }
        });
      });

      try {
        observer.observe({ entryTypes: ["longtask"] });
        this.observers.push(observer);
      } catch (e) {
        logger.debug("Long task observer not supported");
      }
    }
  }

  // 监听内存使用
  observeMemoryUsage() {
    if ("memory" in performance) {
      setInterval(() => {
        const memory = performance.memory;
        this.recordMetric("memory_usage", {
          used: memory.usedJSHeapSize,
          total: memory.totalJSHeapSize,
          limit: memory.jsHeapSizeLimit,
          usage_percentage:
            (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100,
        });
      }, 10000); // 每10秒检查一次
    }
  }

  // 监听网络状态
  observeNetworkStatus() {
    if ("connection" in navigator) {
      const updateNetworkInfo = () => {
        const connection = navigator.connection;
        this.recordMetric("network_status", {
          effective_type: connection.effectiveType,
          downlink: connection.downlink,
          rtt: connection.rtt,
          save_data: connection.saveData,
        });
      };

      updateNetworkInfo();
      connection.addEventListener("change", updateNetworkInfo);
    }
  }

  // 记录指标
  recordMetric(name, data) {
    if (!this.isEnabled) return;

    const timestamp = Date.now();
    const metric = {
      name,
      data,
      timestamp,
      url: window.location.href,
      user_agent: navigator.userAgent,
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    this.metrics.get(name).push(metric);

    // 限制每个指标的历史记录数量
    const history = this.metrics.get(name);
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }

    logger.debug("Performance metric recorded", { name, data });
  }

  // 获取指标
  getMetrics(name) {
    if (name) {
      return this.metrics.get(name) || [];
    }

    const allMetrics = {};
    this.metrics.forEach((value, key) => {
      allMetrics[key] = value;
    });

    return allMetrics;
  }

  // 获取指标摘要
  getMetricsSummary() {
    const summary = {};

    this.metrics.forEach((metrics, name) => {
      if (metrics.length === 0) return;

      const values = metrics
        .map((m) => {
          if (typeof m.data === "number") return m.data;
          if (m.data.duration) return m.data.duration;
          if (m.data.total_time) return m.data.total_time;
          return 0;
        })
        .filter((v) => v > 0);

      if (values.length > 0) {
        summary[name] = {
          count: values.length,
          min: Math.min(...values),
          max: Math.max(...values),
          avg: values.reduce((a, b) => a + b, 0) / values.length,
          latest: metrics[metrics.length - 1],
        };
      }
    });

    return summary;
  }

  // 启动定期报告
  startReporting() {
    if (this.reportTimer) {
      clearInterval(this.reportTimer);
    }

    this.reportTimer = setInterval(() => {
      this.reportMetrics();
    }, this.reportInterval);
  }

  // 报告指标到服务器
  async reportMetrics() {
    if (!this.isEnabled) return;

    const summary = this.getMetricsSummary();
    if (Object.keys(summary).length === 0) return;

    try {
      await fetch("/api/monitoring/performance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          metrics: summary,
          timestamp: Date.now(),
          url: window.location.href,
          user_agent: navigator.userAgent,
        }),
      });

      logger.debug("Performance metrics reported", {
        count: Object.keys(summary).length,
      });
    } catch (error) {
      logger.error("Failed to report performance metrics", {}, error);
    }
  }

  // 清空指标
  clearMetrics() {
    this.metrics.clear();
  }

  // 启用/禁用监控
  setEnabled(enabled) {
    this.isEnabled = enabled;
    if (!enabled && this.reportTimer) {
      clearInterval(this.reportTimer);
      this.reportTimer = null;
    } else if (enabled && !this.reportTimer) {
      this.startReporting();
    }
  }

  // 销毁监控器
  destroy() {
    this.observers.forEach((observer) => observer.disconnect());
    this.observers = [];

    if (this.reportTimer) {
      clearInterval(this.reportTimer);
      this.reportTimer = null;
    }

    this.clearMetrics();
  }
}

// 全局性能收集器实例
export const performanceCollector = new PerformanceCollector();

// 性能测量工具
export class PerformanceMeasure {
  constructor(name) {
    this.name = name;
    this.startTime = performance.now();
    this.marks = new Map();
  }

  // 添加标记
  mark(label) {
    this.marks.set(label, performance.now() - this.startTime);
    return this;
  }

  // 结束测量
  end() {
    const endTime = performance.now();
    const duration = endTime - this.startTime;

    const result = {
      name: this.name,
      duration,
      marks: Object.fromEntries(this.marks),
      timestamp: Date.now(),
    };

    performanceCollector.recordMetric("custom_measure", result);

    logger.debug("Performance measure completed", result);

    return result;
  }
}

// 便捷函数
export const measure = (name) => new PerformanceMeasure(name);

// React Hook for performance measurement
// 注意：使用此Hook时需要在组件文件中导入React
export const usePerformanceMeasure = (name) => {
  const [measure, setMeasure] = React.useState(null);

  React.useEffect(() => {
    const performanceMeasure = new PerformanceMeasure(name);
    setMeasure(performanceMeasure);

    return () => {
      if (performanceMeasure) {
        performanceMeasure.end();
      }
    };
  }, [name]);

  return measure;
};

// 组件性能监控HOC
export const withPerformanceMonitoring = (WrappedComponent, componentName) => {
  return React.forwardRef((props, ref) => {
    const measureRef = React.useRef(null);

    React.useEffect(() => {
      measureRef.current = new PerformanceMeasure(`component_${componentName}`);
      measureRef.current.mark("mount");

      return () => {
        if (measureRef.current) {
          measureRef.current.mark("unmount").end();
        }
      };
    }, []);

    React.useEffect(() => {
      if (measureRef.current) {
        measureRef.current.mark("update");
      }
    });

    return <WrappedComponent {...props} ref={ref} />;
  });
};

// 路由性能监控
export const routePerformanceMiddleware = (routeName) => {
  const measure = new PerformanceMeasure(`route_${routeName}`);

  return {
    onEnter: () => measure.mark("enter"),
    onLeave: () => measure.mark("leave").end(),
  };
};

// Web Vitals 监控
export const observeWebVitals = () => {
  if (typeof window === "undefined") return;

  // 监控 Largest Contentful Paint (LCP)
  if ("PerformanceObserver" in window) {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];

      performanceCollector.recordMetric("web_vitals_lcp", {
        value: lastEntry.startTime,
        element: lastEntry.element?.tagName || "unknown",
      });
    });

    try {
      lcpObserver.observe({ entryTypes: ["largest-contentful-paint"] });
    } catch (e) {
      logger.debug("LCP observer not supported");
    }
  }

  // 监控 First Input Delay (FID)
  if ("PerformanceObserver" in window) {
    const fidObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        performanceCollector.recordMetric("web_vitals_fid", {
          value: entry.processingStart - entry.startTime,
          event_type: entry.name,
        });
      });
    });

    try {
      fidObserver.observe({ entryTypes: ["first-input"] });
    } catch (e) {
      logger.debug("FID observer not supported");
    }
  }

  // 监控 Cumulative Layout Shift (CLS)
  if ("PerformanceObserver" in window) {
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;

          performanceCollector.recordMetric("web_vitals_cls", {
            value: clsValue,
            shift_value: entry.value,
          });
        }
      });
    });

    try {
      clsObserver.observe({ entryTypes: ["layout-shift"] });
    } catch (e) {
      logger.debug("CLS observer not supported");
    }
  }
};

// 初始化性能监控
export const initPerformanceMonitoring = (options = {}) => {
  const {
    enabled = true,
    reportInterval = 30000,
    observeWebVitals: enableWebVitals = true,
  } = options;

  performanceCollector.setEnabled(enabled);
  performanceCollector.reportInterval = reportInterval;

  if (enableWebVitals) {
    observeWebVitals();
  }

  logger.info("Performance monitoring initialized", {
    enabled,
    reportInterval,
    webVitals: enableWebVitals,
  });

  return performanceCollector;
};

// 页面卸载时的清理
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    performanceCollector.reportMetrics();
  });
}

export default {
  performanceCollector,
  PerformanceMeasure,
  measure,
  withPerformanceMonitoring,
  routePerformanceMiddleware,
  initPerformanceMonitoring,
};
