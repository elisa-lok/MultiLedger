package utils

import (
	"context"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
	"gopkg.in/natefinch/lumberjack.v2"
)

// LogLevel 日志级别
type LogLevel string

const (
	LogLevelTrace LogLevel = "trace"
	LogLevelDebug LogLevel = "debug"
	LogLevelInfo  LogLevel = "info"
	LogLevelWarn  LogLevel = "warn"
	LogLevelError LogLevel = "error"
	LogLevelFatal LogLevel = "fatal"
	LogLevelPanic LogLevel = "panic"
)

// Logger 日志器接口
type Logger interface {
	Trace(args ...interface{})
	Debug(args ...interface{})
	Info(args ...interface{})
	Warn(args ...interface{})
	Error(args ...interface{})
	Fatal(args ...interface{})
	Panic(args ...interface{})

	Tracef(format string, args ...interface{})
	Debugf(format string, args ...interface{})
	Infof(format string, args ...interface{})
	Warnf(format string, args ...interface{})
	Errorf(format string, args ...interface{})
	Fatalf(format string, args ...interface{})
	Panicf(format string, args ...interface{})

	WithField(key string, value interface{}) Logger
	WithFields(fields map[string]interface{}) Logger
	WithContext(ctx context.Context) Logger
	WithError(err error) Logger
}

// LogrusLogger logrus实现的日志器
type LogrusLogger struct {
	entry *logrus.Entry
}

// LogConfig 日志配置
type LogConfig struct {
	Level      LogLevel `json:"level" yaml:"level"`
	Format     string   `json:"format" yaml:"format"` // json, text
	Output     string   `json:"output" yaml:"output"` // stdout, file, both
	FilePath   string   `json:"file_path" yaml:"file_path"`
	MaxSize    int      `json:"max_size" yaml:"max_size"`       // MB
	MaxBackups int      `json:"max_backups" yaml:"max_backups"` // 保留的旧日志文件数量
	MaxAge     int      `json:"max_age" yaml:"max_age"`         // 天数
	Compress   bool     `json:"compress" yaml:"compress"`       // 是否压缩旧日志文件
}

// DefaultLogConfig 默认日志配置
func DefaultLogConfig() *LogConfig {
	return &LogConfig{
		Level:      LogLevelInfo,
		Format:     "json",
		Output:     "both",
		FilePath:   "logs/app.log",
		MaxSize:    100,
		MaxBackups: 5,
		MaxAge:     30,
		Compress:   true,
	}
}

// NewLogger 创建新的日志器
func NewLogger(config *LogConfig) Logger {
	if config == nil {
		config = DefaultLogConfig()
	}

	logger := logrus.New()

	// 设置日志级别
	level, err := logrus.ParseLevel(string(config.Level))
	if err != nil {
		level = logrus.InfoLevel
	}
	logger.SetLevel(level)

	// 设置日志格式
	if config.Format == "json" {
		logger.SetFormatter(&logrus.JSONFormatter{
			TimestampFormat: time.RFC3339,
			FieldMap: logrus.FieldMap{
				logrus.FieldKeyTime:  "timestamp",
				logrus.FieldKeyLevel: "level",
				logrus.FieldKeyMsg:   "message",
				logrus.FieldKeyFunc:  "function",
				logrus.FieldKeyFile:  "file",
			},
		})
	} else {
		logger.SetFormatter(&logrus.TextFormatter{
			TimestampFormat: "2006-01-02 15:04:05",
			FullTimestamp:   true,
			ForceColors:     true,
		})
	}

	// 设置输出
	var writers []io.Writer

	if config.Output == "stdout" || config.Output == "both" {
		writers = append(writers, os.Stdout)
	}

	if config.Output == "file" || config.Output == "both" {
		// 确保日志目录存在
		logDir := filepath.Dir(config.FilePath)
		if err := os.MkdirAll(logDir, 0755); err != nil {
			fmt.Printf("创建日志目录失败: %v\n", err)
		} else {
			// 使用lumberjack进行日志轮转
			fileWriter := &lumberjack.Logger{
				Filename:   config.FilePath,
				MaxSize:    config.MaxSize,
				MaxBackups: config.MaxBackups,
				MaxAge:     config.MaxAge,
				Compress:   config.Compress,
			}
			writers = append(writers, fileWriter)
		}
	}

	if len(writers) > 0 {
		logger.SetOutput(io.MultiWriter(writers...))
	}

	// 启用调用者信息
	logger.SetReportCaller(true)

	return &LogrusLogger{
		entry: logrus.NewEntry(logger),
	}
}

// 实现Logger接口
func (l *LogrusLogger) Trace(args ...interface{}) {
	l.entry.Trace(args...)
}

func (l *LogrusLogger) Debug(args ...interface{}) {
	l.entry.Debug(args...)
}

func (l *LogrusLogger) Info(args ...interface{}) {
	l.entry.Info(args...)
}

func (l *LogrusLogger) Warn(args ...interface{}) {
	l.entry.Warn(args...)
}

func (l *LogrusLogger) Error(args ...interface{}) {
	l.entry.Error(args...)
}

func (l *LogrusLogger) Fatal(args ...interface{}) {
	l.entry.Fatal(args...)
}

func (l *LogrusLogger) Panic(args ...interface{}) {
	l.entry.Panic(args...)
}

func (l *LogrusLogger) Tracef(format string, args ...interface{}) {
	l.entry.Tracef(format, args...)
}

func (l *LogrusLogger) Debugf(format string, args ...interface{}) {
	l.entry.Debugf(format, args...)
}

func (l *LogrusLogger) Infof(format string, args ...interface{}) {
	l.entry.Infof(format, args...)
}

func (l *LogrusLogger) Warnf(format string, args ...interface{}) {
	l.entry.Warnf(format, args...)
}

func (l *LogrusLogger) Errorf(format string, args ...interface{}) {
	l.entry.Errorf(format, args...)
}

func (l *LogrusLogger) Fatalf(format string, args ...interface{}) {
	l.entry.Fatalf(format, args...)
}

func (l *LogrusLogger) Panicf(format string, args ...interface{}) {
	l.entry.Panicf(format, args...)
}

func (l *LogrusLogger) WithField(key string, value interface{}) Logger {
	return &LogrusLogger{
		entry: l.entry.WithField(key, value),
	}
}

func (l *LogrusLogger) WithFields(fields map[string]interface{}) Logger {
	return &LogrusLogger{
		entry: l.entry.WithFields(fields),
	}
}

func (l *LogrusLogger) WithContext(ctx context.Context) Logger {
	return &LogrusLogger{
		entry: l.entry.WithContext(ctx),
	}
}

func (l *LogrusLogger) WithError(err error) Logger {
	return &LogrusLogger{
		entry: l.entry.WithError(err),
	}
}

// LogRequest 记录HTTP请求
func (l *LogrusLogger) LogRequest(method, path, userAgent, clientIP string, statusCode int, duration time.Duration) {
	fields := map[string]interface{}{
		"method":      method,
		"path":        path,
		"user_agent":  userAgent,
		"client_ip":   clientIP,
		"status_code": statusCode,
		"duration_ms": duration.Milliseconds(),
		"type":        "http_request",
	}

	logEntry := l.WithFields(fields)

	if statusCode >= 500 {
		logEntry.Error("HTTP request completed with server error")
	} else if statusCode >= 400 {
		logEntry.Warn("HTTP request completed with client error")
	} else {
		logEntry.Info("HTTP request completed successfully")
	}
}

// LogPerformance 记录性能指标
func (l *LogrusLogger) LogPerformance(operation string, duration time.Duration, metadata map[string]interface{}) {
	fields := map[string]interface{}{
		"operation":   operation,
		"duration_ms": duration.Milliseconds(),
		"type":        "performance",
	}

	// 添加元数据
	for k, v := range metadata {
		fields[k] = v
	}

	l.WithFields(fields).Info("Performance metric recorded")
}

// LogSecurityEvent 记录安全事件
func (l *LogrusLogger) LogSecurityEvent(eventType, userID, clientIP string, details map[string]interface{}) {
	fields := map[string]interface{}{
		"event_type": eventType,
		"user_id":    userID,
		"client_ip":  clientIP,
		"type":       "security_event",
		"timestamp":  time.Now(),
	}

	// 添加详细信息
	for k, v := range details {
		fields[k] = v
	}

	l.WithFields(fields).Warn("Security event detected")
}

// 全局日志器实例
var defaultLogger Logger

// InitLogger 初始化全局日志器
func InitLogger(config *LogConfig) {
	defaultLogger = NewLogger(config)
}

// GetLogger 获取全局日志器
func GetLogger() Logger {
	if defaultLogger == nil {
		defaultLogger = NewLogger(nil)
	}
	return defaultLogger
}

// 便捷函数
func Trace(args ...interface{}) {
	GetLogger().Trace(args...)
}

func Debug(args ...interface{}) {
	GetLogger().Debug(args...)
}

func Info(args ...interface{}) {
	GetLogger().Info(args...)
}

func Warn(args ...interface{}) {
	GetLogger().Warn(args...)
}

func Error(args ...interface{}) {
	GetLogger().Error(args...)
}

func Fatal(args ...interface{}) {
	GetLogger().Fatal(args...)
}

func Panic(args ...interface{}) {
	GetLogger().Panic(args...)
}

func Tracef(format string, args ...interface{}) {
	GetLogger().Tracef(format, args...)
}

func Debugf(format string, args ...interface{}) {
	GetLogger().Debugf(format, args...)
}

func Infof(format string, args ...interface{}) {
	GetLogger().Infof(format, args...)
}

func Warnf(format string, args ...interface{}) {
	GetLogger().Warnf(format, args...)
}

func Errorf(format string, args ...interface{}) {
	GetLogger().Errorf(format, args...)
}

func Fatalf(format string, args ...interface{}) {
	GetLogger().Fatalf(format, args...)
}

func Panicf(format string, args ...interface{}) {
	GetLogger().Panicf(format, args...)
}

func WithField(key string, value interface{}) Logger {
	return GetLogger().WithField(key, value)
}

func WithFields(fields map[string]interface{}) Logger {
	return GetLogger().WithFields(fields)
}

func WithContext(ctx context.Context) Logger {
	return GetLogger().WithContext(ctx)
}

func WithError(err error) Logger {
	return GetLogger().WithError(err)
}

// 为全局日志器添加这些方法
func LogRequest(method, path, userAgent, clientIP string, statusCode int, duration time.Duration) {
	if logger, ok := GetLogger().(*LogrusLogger); ok {
		logger.LogRequest(method, path, userAgent, clientIP, statusCode, duration)
	}
}

func LogPerformance(operation string, duration time.Duration, metadata map[string]interface{}) {
	if logger, ok := GetLogger().(*LogrusLogger); ok {
		logger.LogPerformance(operation, duration, metadata)
	}
}

func LogSecurityEvent(eventType, userID, clientIP string, details map[string]interface{}) {
	if logger, ok := GetLogger().(*LogrusLogger); ok {
		logger.LogSecurityEvent(eventType, userID, clientIP, details)
	}
}

// LoggerMiddleware Gin日志中间件
func LoggerMiddleware(logger Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path
		raw := c.Request.URL.RawQuery

		// 处理请求
		c.Next()

		// 计算延迟
		latency := time.Since(start)
		clientIP := c.ClientIP()
		method := c.Request.Method
		statusCode := c.Writer.Status()
		bodySize := c.Writer.Size()

		if raw != "" {
			path = path + "?" + raw
		}

		// 获取用户信息
		userID := ""
		username := ""
		if uid, exists := c.Get("user_id"); exists {
			userID = fmt.Sprintf("%v", uid)
		}
		if uname, exists := c.Get("username"); exists {
			username = fmt.Sprintf("%v", uname)
		}

		// 构建日志字段
		fields := map[string]interface{}{
			"method":      method,
			"path":        path,
			"status_code": statusCode,
			"latency":     latency.String(),
			"client_ip":   clientIP,
			"body_size":   bodySize,
			"user_agent":  c.Request.UserAgent(),
		}

		if userID != "" {
			fields["user_id"] = userID
		}
		if username != "" {
			fields["username"] = username
		}

		// 根据状态码选择日志级别
		message := fmt.Sprintf("%s %s %d", method, path, statusCode)
		logEntry := logger.WithFields(fields)

		if statusCode >= 500 {
			logEntry.Error(message)
		} else if statusCode >= 400 {
			logEntry.Warn(message)
		} else {
			logEntry.Info(message)
		}
	}
}

// RequestIDMiddleware 请求ID中间件
func RequestIDMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		requestID := c.GetHeader("X-Request-ID")
		if requestID == "" {
			requestID = generateRequestID()
		}
		c.Set("request_id", requestID)
		c.Header("X-Request-ID", requestID)
		c.Next()
	}
}

// generateRequestID 生成请求ID
func generateRequestID() string {
	return fmt.Sprintf("%d-%s", time.Now().UnixNano(), randomString(8))
}

// randomString 生成随机字符串
func randomString(length int) string {
	const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	b := make([]byte, length)
	for i := range b {
		b[i] = charset[time.Now().UnixNano()%int64(len(charset))]
	}
	return string(b)
}

// GetCallerInfo 获取调用者信息
func GetCallerInfo(skip int) (string, string, int) {
	pc, file, line, ok := runtime.Caller(skip)
	if !ok {
		return "unknown", "unknown", 0
	}

	funcName := runtime.FuncForPC(pc).Name()
	// 简化函数名
	if lastSlash := strings.LastIndex(funcName, "/"); lastSlash >= 0 {
		funcName = funcName[lastSlash+1:]
	}

	// 简化文件路径
	if lastSlash := strings.LastIndex(file, "/"); lastSlash >= 0 {
		file = file[lastSlash+1:]
	}

	return funcName, file, line
}

// LogWithContext 带上下文的日志记录
func LogWithContext(ctx context.Context, level LogLevel, message string, fields map[string]interface{}, err error) {
	logger := GetLogger()

	// 从上下文获取信息
	if ctx != nil {
		logger = logger.WithContext(ctx)
	}

	// 添加字段
	if fields != nil {
		logger = logger.WithFields(fields)
	}

	// 添加错误
	if err != nil {
		logger = logger.WithError(err)
	}

	// 记录日志
	switch level {
	case LogLevelTrace:
		logger.Trace(message)
	case LogLevelDebug:
		logger.Debug(message)
	case LogLevelInfo:
		logger.Info(message)
	case LogLevelWarn:
		logger.Warn(message)
	case LogLevelError:
		logger.Error(message)
	case LogLevelFatal:
		logger.Fatal(message)
	case LogLevelPanic:
		logger.Panic(message)
	default:
		logger.Info(message)
	}
}
