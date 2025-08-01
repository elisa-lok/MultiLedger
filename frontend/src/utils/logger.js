// 前端日志系统

// 日志级别
export const LogLevels = {
  TRACE: 0,
  DEBUG: 1,
  INFO: 2,
  WARN: 3,
  ERROR: 4,
  FATAL: 5,
};

// 日志级别名称
export const LogLevelNames = {
  [LogLevels.TRACE]: "TRACE",
  [LogLevels.DEBUG]: "DEBUG",
  [LogLevels.INFO]: "INFO",
  [LogLevels.WARN]: "WARN",
  [LogLevels.ERROR]: "ERROR",
  [LogLevels.FATAL]: "FATAL",
};

// 日志配置
class LoggerConfig {
  constructor() {
    this.level = LogLevels.INFO;
    this.enableConsole = true;
    this.enableRemote = false;
    this.remoteEndpoint = "/api/logs";
    this.bufferSize = 100;
    this.flushInterval = 5000; // 5秒
    this.enableStackTrace = false;
    this.enableTimestamp = true;
    this.enableUserInfo = true;
    this.enableSessionInfo = true;
  }
}

// 日志条目
class LogEntry {
  constructor(level, message, data = {}, error = null) {
    this.id = this.generateId();
    this.timestamp = new Date().toISOString();
    this.level = level;
    this.levelName = LogLevelNames[level];
    this.message = message;
    this.data = data;
    this.error = error;
    this.url = window.location.href;
    this.userAgent = navigator.userAgent;

    // 用户信息
    if (this.config?.enableUserInfo) {
      this.userId = localStorage.getItem("userId");
      this.username = localStorage.getItem("username");
    }

    // 会话信息
    if (this.config?.enableSessionInfo) {
      this.sessionId = sessionStorage.getItem("sessionId");
      this.requestId = this.getRequestId();
    }

    // 堆栈跟踪
    if (this.config?.enableStackTrace || level >= LogLevels.ERROR) {
      this.stack = this.getStackTrace();
    }
  }

  generateId() {
    return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getRequestId() {
    // 从当前请求头或上下文获取请求ID
    return window.currentRequestId || null;
  }

  getStackTrace() {
    try {
      throw new Error();
    } catch (e) {
      return e.stack;
    }
  }
}

// 日志器类
export class Logger {
  constructor(name = "default", config = new LoggerConfig()) {
    this.name = name;
    this.config = config;
    this.buffer = [];
    this.flushTimer = null;
    this.startFlushTimer();
  }

  // 设置日志级别
  setLevel(level) {
    this.config.level = level;
  }

  // 设置配置
  setConfig(config) {
    this.config = { ...this.config, ...config };
  }

  // 检查是否应该记录日志
  shouldLog(level) {
    return level >= this.config.level;
  }

  // 记录日志
  log(level, message, data = {}, error = null) {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry = new LogEntry(level, message, data, error);

    // 控制台输出
    if (this.config.enableConsole) {
      this.logToConsole(entry);
    }

    // 添加到缓冲区
    if (this.config.enableRemote) {
      this.buffer.push(entry);

      // 如果是错误或致命错误，立即刷新
      if (level >= LogLevels.ERROR) {
        this.flush();
      }
    }

    return entry;
  }

  // 控制台输出
  logToConsole(entry) {
    const { level, levelName, message, data, error } = entry;
    const timestamp = this.config.enableTimestamp
      ? `[${new Date(entry.timestamp).toLocaleTimeString()}]`
      : "";
    const prefix = `${timestamp}[${levelName}][${this.name}]`;

    const args = [prefix, message];

    if (Object.keys(data).length > 0) {
      args.push(data);
    }

    if (error) {
      args.push(error);
    }

    // 根据级别选择控制台方法
    switch (level) {
      case LogLevels.TRACE:
      case LogLevels.DEBUG:
        console.debug(...args);
        break;
      case LogLevels.INFO:
        console.info(...args);
        break;
      case LogLevels.WARN:
        console.warn(...args);
        break;
      case LogLevels.ERROR:
      case LogLevels.FATAL:
        console.error(...args);
        break;
      default:
        console.log(...args);
    }
  }

  // 刷新缓冲区到远程服务器
  async flush() {
    if (this.buffer.length === 0) {
      return;
    }

    const logs = [...this.buffer];
    this.buffer = [];

    try {
      await fetch(this.config.remoteEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ logs }),
      });
    } catch (error) {
      console.error("Failed to send logs to server:", error);
      // 将日志重新添加到缓冲区
      this.buffer.unshift(...logs);
    }
  }

  // 启动定时刷新
  startFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);
  }

  // 停止定时刷新
  stopFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  // 便捷方法
  trace(message, data = {}) {
    return this.log(LogLevels.TRACE, message, data);
  }

  debug(message, data = {}) {
    return this.log(LogLevels.DEBUG, message, data);
  }

  info(message, data = {}) {
    return this.log(LogLevels.INFO, message, data);
  }

  warn(message, data = {}) {
    return this.log(LogLevels.WARN, message, data);
  }

  error(message, data = {}, error = null) {
    return this.log(LogLevels.ERROR, message, data, error);
  }

  fatal(message, data = {}, error = null) {
    return this.log(LogLevels.FATAL, message, data, error);
  }

  // 创建子日志器
  child(name) {
    return new Logger(`${this.name}.${name}`, this.config);
  }

  // 销毁日志器
  destroy() {
    this.stopFlushTimer();
    this.flush(); // 最后一次刷新
  }
}

// 全局日志器实例
export const logger = new Logger("app");

// 设置全局日志配置
export const configureLogger = (config) => {
  logger.setConfig(config);
};

// 便捷函数
export const trace = (message, data) => logger.trace(message, data);
export const debug = (message, data) => logger.debug(message, data);
export const info = (message, data) => logger.info(message, data);
export const warn = (message, data) => logger.warn(message, data);
export const error = (message, data, err) => logger.error(message, data, err);
export const fatal = (message, data, err) => logger.fatal(message, data, err);

// 性能日志工具
export class PerformanceLogger {
  constructor(logger) {
    this.logger = logger;
    this.marks = new Map();
  }

  // 开始计时
  start(name) {
    const startTime = performance.now();
    this.marks.set(name, startTime);
    this.logger.debug(`Performance: ${name} started`);
    return startTime;
  }

  // 结束计时
  end(name, data = {}) {
    const endTime = performance.now();
    const startTime = this.marks.get(name);

    if (startTime === undefined) {
      this.logger.warn(`Performance: ${name} was not started`);
      return null;
    }

    const duration = endTime - startTime;
    this.marks.delete(name);

    this.logger.info(`Performance: ${name} completed`, {
      duration: `${duration.toFixed(2)}ms`,
      ...data,
    });

    return duration;
  }

  // 测量函数执行时间
  async measure(name, fn) {
    this.start(name);
    try {
      const result = await fn();
      this.end(name, { success: true });
      return result;
    } catch (error) {
      this.end(name, { success: false, error: error.message });
      throw error;
    }
  }
}

// 全局性能日志器
export const performanceLogger = new PerformanceLogger(logger);

// API 请求日志中间件
export const createApiLogger = (logger) => {
  return {
    request: (config) => {
      const requestId = `req_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      config.metadata = { requestId, startTime: performance.now() };

      logger.info("API Request", {
        requestId,
        method: config.method?.toUpperCase(),
        url: config.url,
        headers: config.headers,
        data: config.data,
      });

      return config;
    },

    response: (response) => {
      const { requestId, startTime } = response.config.metadata || {};
      const duration = performance.now() - startTime;

      logger.info("API Response", {
        requestId,
        status: response.status,
        statusText: response.statusText,
        duration: `${duration.toFixed(2)}ms`,
        headers: response.headers,
        data: response.data,
      });

      return response;
    },

    error: (error) => {
      const { requestId, startTime } = error.config?.metadata || {};
      const duration = startTime ? performance.now() - startTime : null;

      logger.error(
        "API Error",
        {
          requestId,
          message: error.message,
          status: error.response?.status,
          statusText: error.response?.statusText,
          duration: duration ? `${duration.toFixed(2)}ms` : null,
          url: error.config?.url,
          method: error.config?.method?.toUpperCase(),
        },
        error
      );

      return Promise.reject(error);
    },
  };
};

// React Hook for logging
export const useLogger = (name) => {
  const componentLogger = logger.child(name);

  return {
    trace: componentLogger.trace.bind(componentLogger),
    debug: componentLogger.debug.bind(componentLogger),
    info: componentLogger.info.bind(componentLogger),
    warn: componentLogger.warn.bind(componentLogger),
    error: componentLogger.error.bind(componentLogger),
    fatal: componentLogger.fatal.bind(componentLogger),
  };
};

// 用户行为日志
export const logUserAction = (action, data = {}) => {
  logger.info("User Action", {
    action,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    ...data,
  });
};

// 页面访问日志
export const logPageView = (page, data = {}) => {
  logger.info("Page View", {
    page,
    timestamp: new Date().toISOString(),
    url: window.location.href,
    referrer: document.referrer,
    ...data,
  });
};

// 错误边界日志
export const logComponentError = (error, errorInfo, componentName) => {
  logger.error(
    "Component Error",
    {
      component: componentName,
      errorInfo,
      stack: error.stack,
    },
    error
  );
};

// 初始化日志系统
export const initializeLogger = (config = {}) => {
  // 设置默认配置
  const defaultConfig = {
    level:
      process.env.NODE_ENV === "development" ? LogLevels.DEBUG : LogLevels.INFO,
    enableConsole: true,
    enableRemote: process.env.NODE_ENV === "production",
    enableStackTrace: process.env.NODE_ENV === "development",
  };

  configureLogger({ ...defaultConfig, ...config });

  // 记录初始化日志
  logger.info("Logger initialized", {
    config: logger.config,
    environment: process.env.NODE_ENV,
    userAgent: navigator.userAgent,
    url: window.location.href,
  });

  // 页面卸载时刷新日志
  window.addEventListener("beforeunload", () => {
    logger.flush();
  });

  return logger;
};

// 默认初始化
if (typeof window !== "undefined") {
  initializeLogger();
}
