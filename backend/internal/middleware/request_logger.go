package middleware

import (
	"bytes"
	"fmt"
	"io"
	"time"

	"multi-currency-accounting/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// RequestLoggerMiddleware 请求日志中间件
func RequestLoggerMiddleware(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		// 生成请求ID
		requestID := uuid.New().String()
		c.Set("request_id", requestID)

		// 记录开始时间
		startTime := time.Now()

		// 获取请求信息
		method := c.Request.Method
		path := c.Request.URL.Path
		clientIP := c.ClientIP()
		userAgent := c.Request.UserAgent()

		// 获取用户ID（如果已认证）
		userID, _ := GetCurrentUserID(c)

		// 记录请求开始
		logger.WithFields(map[string]interface{}{
			"request_id": requestID,
			"user_id":    userID,
			"method":     method,
			"path":       path,
			"client_ip":  clientIP,
			"user_agent": userAgent,
			"type":       "request_start",
		}).Info("HTTP request started")

		// 处理请求
		c.Next()

		// 计算处理时间
		duration := time.Since(startTime)
		statusCode := c.Writer.Status()

		// 记录请求完成
		utils.LogRequest(method, path, userAgent, clientIP, statusCode, duration)

		// 如果是错误状态码，记录额外信息
		if statusCode >= 400 {
			logger.WithFields(map[string]interface{}{
				"request_id":  requestID,
				"user_id":     userID,
				"method":      method,
				"path":        path,
				"client_ip":   clientIP,
				"status_code": statusCode,
				"duration_ms": duration.Milliseconds(),
				"type":        "request_error",
			}).Warn("HTTP request completed with error")
		}
	}
}

// DetailedRequestLoggerMiddleware 详细请求日志中间件（包含请求体和响应体）
func DetailedRequestLoggerMiddleware(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		// 生成请求ID
		requestID := uuid.New().String()
		c.Set("request_id", requestID)

		// 记录开始时间
		startTime := time.Now()

		// 获取请求信息
		method := c.Request.Method
		path := c.Request.URL.Path
		clientIP := c.ClientIP()
		userAgent := c.Request.UserAgent()

		// 获取用户ID（如果已认证）
		userID, _ := GetCurrentUserID(c)

		// 读取请求体
		var requestBody []byte
		if c.Request.Body != nil {
			requestBody, _ = io.ReadAll(c.Request.Body)
			c.Request.Body = io.NopCloser(bytes.NewBuffer(requestBody))
		}

		// 创建响应体写入器
		responseWriter := &responseBodyWriter{
			ResponseWriter: c.Writer,
			body:           &bytes.Buffer{},
		}
		c.Writer = responseWriter

		// 记录请求开始（包含请求体）
		fields := map[string]interface{}{
			"request_id": requestID,
			"user_id":    userID,
			"method":     method,
			"path":       path,
			"client_ip":  clientIP,
			"user_agent": userAgent,
			"type":       "detailed_request_start",
		}

		// 只记录非敏感路径的请求体
		if !isSensitivePath(path) && len(requestBody) > 0 && len(requestBody) < 1024 {
			fields["request_body"] = string(requestBody)
		}

		logger.WithFields(fields).Info("HTTP request started (detailed)")

		// 处理请求
		c.Next()

		// 计算处理时间
		duration := time.Since(startTime)
		statusCode := c.Writer.Status()
		responseBody := responseWriter.body.String()

		// 记录请求完成（包含响应体）
		responseFields := map[string]interface{}{
			"request_id":  requestID,
			"user_id":     userID,
			"method":      method,
			"path":        path,
			"client_ip":   clientIP,
			"status_code": statusCode,
			"duration_ms": duration.Milliseconds(),
			"type":        "detailed_request_complete",
		}

		// 只记录非敏感路径的响应体
		if !isSensitivePath(path) && len(responseBody) > 0 && len(responseBody) < 1024 {
			responseFields["response_body"] = responseBody
		}

		if statusCode >= 400 {
			logger.WithFields(responseFields).Warn("HTTP request completed with error (detailed)")
		} else {
			logger.WithFields(responseFields).Info("HTTP request completed (detailed)")
		}
	}
}

// responseBodyWriter 响应体写入器
type responseBodyWriter struct {
	gin.ResponseWriter
	body *bytes.Buffer
}

func (w *responseBodyWriter) Write(b []byte) (int, error) {
	w.body.Write(b)
	return w.ResponseWriter.Write(b)
}

// isSensitivePath 检查是否为敏感路径
func isSensitivePath(path string) bool {
	sensitivePaths := []string{
		"/api/auth/login",
		"/api/auth/register",
		"/api/auth/password",
		"/api/backup",
	}

	for _, sensitivePath := range sensitivePaths {
		if contains(path, sensitivePath) {
			return true
		}
	}
	return false
}

// SlowRequestMiddleware 慢请求监控中间件
func SlowRequestMiddleware(logger utils.Logger, threshold time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		startTime := time.Now()

		c.Next()

		duration := time.Since(startTime)

		// 如果请求处理时间超过阈值，记录慢请求
		if duration > threshold {
			requestID := c.GetString("request_id")
			userID, _ := GetCurrentUserID(c)

			logger.WithFields(map[string]interface{}{
				"request_id":   requestID,
				"user_id":      userID,
				"method":       c.Request.Method,
				"path":         c.Request.URL.Path,
				"client_ip":    c.ClientIP(),
				"duration_ms":  duration.Milliseconds(),
				"threshold_ms": threshold.Milliseconds(),
				"type":         "slow_request",
			}).Warn("Slow request detected")
		}
	}
}

// RequestMetricsMiddleware 请求指标中间件
func RequestMetricsMiddleware(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		startTime := time.Now()

		c.Next()

		duration := time.Since(startTime)
		statusCode := c.Writer.Status()
		method := c.Request.Method
		path := c.Request.URL.Path

		// 记录请求指标
		logger.WithFields(map[string]interface{}{
			"method":      method,
			"path":        path,
			"status_code": statusCode,
			"duration_ms": duration.Milliseconds(),
			"type":        "request_metrics",
		}).Debug("Request metrics")

		// 记录性能指标
		utils.LogPerformance("http_request", duration, map[string]interface{}{
			"method":      method,
			"path":        path,
			"status_code": statusCode,
		})
	}
}

// SecurityLogMiddleware 安全日志中间件
func SecurityLogMiddleware(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		// 检查可疑请求
		if isSuspiciousRequest(c) {
			userID, _ := GetCurrentUserID(c)

			utils.LogSecurityEvent("suspicious_request", fmt.Sprintf("%d", userID), c.ClientIP(), map[string]interface{}{
				"method":     c.Request.Method,
				"path":       c.Request.URL.Path,
				"user_agent": c.Request.UserAgent(),
				"referer":    c.Request.Referer(),
			})
		}

		c.Next()

		// 检查认证失败
		if c.Writer.Status() == 401 {
			userID, _ := GetCurrentUserID(c)

			utils.LogSecurityEvent("authentication_failed", fmt.Sprintf("%d", userID), c.ClientIP(), map[string]interface{}{
				"method": c.Request.Method,
				"path":   c.Request.URL.Path,
			})
		}

		// 检查权限不足
		if c.Writer.Status() == 403 {
			userID, _ := GetCurrentUserID(c)

			utils.LogSecurityEvent("authorization_failed", fmt.Sprintf("%d", userID), c.ClientIP(), map[string]interface{}{
				"method": c.Request.Method,
				"path":   c.Request.URL.Path,
			})
		}
	}
}

// isSuspiciousRequest 检查是否为可疑请求
func isSuspiciousRequest(c *gin.Context) bool {
	userAgent := c.Request.UserAgent()
	path := c.Request.URL.Path

	// 检查恶意User-Agent
	suspiciousUserAgents := []string{
		"sqlmap",
		"nikto",
		"nmap",
		"masscan",
		"curl/7.0", // 可能的脚本攻击
	}

	for _, suspicious := range suspiciousUserAgents {
		if contains(userAgent, suspicious) {
			return true
		}
	}

	// 检查SQL注入尝试
	sqlInjectionPatterns := []string{
		"'",
		"\"",
		"union",
		"select",
		"drop",
		"insert",
		"update",
		"delete",
		"--",
		"/*",
	}

	for _, pattern := range sqlInjectionPatterns {
		if contains(path, pattern) {
			return true
		}
	}

	// 检查路径遍历尝试
	if contains(path, "..") || contains(path, "~") {
		return true
	}

	return false
}
