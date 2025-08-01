package handlers

import (
	"net/http"
	"time"

	"multi-currency-accounting/internal/utils"

	"github.com/gin-gonic/gin"
)

// ErrorReportRequest 错误报告请求结构
type ErrorReportRequest struct {
	ID        string                 `json:"id"`
	Type      string                 `json:"type"`
	Message   string                 `json:"message"`
	Details   string                 `json:"details,omitempty"`
	Stack     string                 `json:"stack,omitempty"`
	URL       string                 `json:"url"`
	UserAgent string                 `json:"userAgent"`
	Timestamp time.Time              `json:"timestamp"`
	UserID    string                 `json:"userId,omitempty"`
	SessionID string                 `json:"sessionId,omitempty"`
	Context   map[string]interface{} `json:"context,omitempty"`
	Data      map[string]interface{} `json:"data,omitempty"`
	RequestID string                 `json:"requestId,omitempty"`
}

// LogEntry 日志条目结构
type LogEntry struct {
	ID        string                 `json:"id"`
	Level     string                 `json:"level"`
	Message   string                 `json:"message"`
	Data      map[string]interface{} `json:"data,omitempty"`
	Error     string                 `json:"error,omitempty"`
	Stack     string                 `json:"stack,omitempty"`
	URL       string                 `json:"url"`
	UserAgent string                 `json:"userAgent"`
	Timestamp time.Time              `json:"timestamp"`
	UserID    string                 `json:"userId,omitempty"`
	SessionID string                 `json:"sessionId,omitempty"`
	RequestID string                 `json:"requestId,omitempty"`
}

// LogsRequest 批量日志请求结构
type LogsRequest struct {
	Logs []LogEntry `json:"logs"`
}

// ErrorHandler 错误处理器
type ErrorHandler struct {
	logger utils.Logger
}

// NewErrorHandler 创建错误处理器
func NewErrorHandler(logger utils.Logger) *ErrorHandler {
	return &ErrorHandler{
		logger: logger,
	}
}

// ReportError 报告错误
func (h *ErrorHandler) ReportError(c *gin.Context) {
	var req ErrorReportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.AbortWithAppError(c, utils.ErrCodeInvalidRequest, "Invalid error report format")
		return
	}

	// 获取用户信息
	userID := ""
	username := ""
	if uid, exists := c.Get("user_id"); exists {
		userID = uid.(string)
	}
	if uname, exists := c.Get("username"); exists {
		username = uname.(string)
	}

	// 获取请求ID
	requestID := ""
	if rid, exists := c.Get("request_id"); exists {
		requestID = rid.(string)
	}

	// 记录错误报告
	h.logger.WithFields(map[string]interface{}{
		"error_id":         req.ID,
		"error_type":       req.Type,
		"error_url":        req.URL,
		"user_agent":       req.UserAgent,
		"user_id":          userID,
		"username":         username,
		"session_id":       req.SessionID,
		"request_id":       requestID,
		"client_data":      req.Data,
		"client_context":   req.Context,
		"client_timestamp": req.Timestamp,
	}).Error("Client error reported: " + req.Message)

	// 如果有堆栈信息，单独记录
	if req.Stack != "" {
		h.logger.WithFields(map[string]interface{}{
			"error_id": req.ID,
			"stack":    req.Stack,
		}).Debug("Client error stack trace")
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Error report received",
	})
}

// ReceiveLogs 接收前端日志
func (h *ErrorHandler) ReceiveLogs(c *gin.Context) {
	var req LogsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.AbortWithAppError(c, utils.ErrCodeInvalidRequest, "Invalid logs format")
		return
	}

	// 获取用户信息
	userID := ""
	username := ""
	if uid, exists := c.Get("user_id"); exists {
		userID = uid.(string)
	}
	if uname, exists := c.Get("username"); exists {
		username = uname.(string)
	}

	// 获取请求ID
	requestID := ""
	if rid, exists := c.Get("request_id"); exists {
		requestID = rid.(string)
	}

	// 处理每个日志条目
	for _, logEntry := range req.Logs {
		fields := map[string]interface{}{
			"log_id":           logEntry.ID,
			"client_level":     logEntry.Level,
			"client_url":       logEntry.URL,
			"user_agent":       logEntry.UserAgent,
			"user_id":          userID,
			"username":         username,
			"session_id":       logEntry.SessionID,
			"request_id":       requestID,
			"client_data":      logEntry.Data,
			"client_timestamp": logEntry.Timestamp,
		}

		// 如果有客户端请求ID，使用它
		if logEntry.RequestID != "" {
			fields["client_request_id"] = logEntry.RequestID
		}

		loggerEntry := h.logger.WithFields(fields)

		// 如果有错误信息，添加到日志中
		if logEntry.Error != "" {
			loggerEntry = loggerEntry.WithField("client_error", logEntry.Error)
		}

		// 根据客户端日志级别选择服务器日志级别
		message := "Client log: " + logEntry.Message
		switch logEntry.Level {
		case "TRACE", "DEBUG":
			loggerEntry.Debug(message)
		case "INFO":
			loggerEntry.Info(message)
		case "WARN":
			loggerEntry.Warn(message)
		case "ERROR", "FATAL":
			loggerEntry.Error(message)
			// 如果有堆栈信息，单独记录
			if logEntry.Stack != "" {
				h.logger.WithFields(map[string]interface{}{
					"log_id": logEntry.ID,
					"stack":  logEntry.Stack,
				}).Debug("Client error stack trace")
			}
		default:
			loggerEntry.Info(message)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Logs received",
		"count":   len(req.Logs),
	})
}

// GetErrorStats 获取错误统计
func (h *ErrorHandler) GetErrorStats(c *gin.Context) {
	// 这里可以实现错误统计逻辑
	// 例如从日志文件或数据库中统计错误信息

	stats := map[string]interface{}{
		"total_errors":  0,
		"error_types":   map[string]int{},
		"recent_errors": []interface{}{},
		"error_trends":  []interface{}{},
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    stats,
	})
}

// HealthCheck 健康检查
func (h *ErrorHandler) HealthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success":   true,
		"timestamp": time.Now(),
		"status":    "healthy",
		"version":   "1.0.0",
	})
}
