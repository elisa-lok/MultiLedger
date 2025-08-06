package handlers

import (
	"net/http"
	"time"

	"multi-currency-accounting/internal/utils"

	"github.com/gin-gonic/gin"
)

// ErrorReportRequest error report request structure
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

// LogEntry log entry structure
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

// LogsRequest batch log request structure
type LogsRequest struct {
	Logs []LogEntry `json:"logs"`
}

// ErrorHandler error handler
type ErrorHandler struct {
	logger utils.Logger
}

// NewErrorHandler create error handler
func NewErrorHandler(logger utils.Logger) *ErrorHandler {
	return &ErrorHandler{
		logger: logger,
	}
}

// ReportError report error
func (h *ErrorHandler) ReportError(c *gin.Context) {
	var req ErrorReportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.AbortWithAppError(c, utils.ErrCodeInvalidRequest, "Invalid error report format")
		return
	}

	// Get user information
	userID := ""
	username := ""
	if uid, exists := c.Get("user_id"); exists {
		userID = uid.(string)
	}
	if uname, exists := c.Get("username"); exists {
		username = uname.(string)
	}

	// Get request ID
	requestID := ""
	if rid, exists := c.Get("request_id"); exists {
		requestID = rid.(string)
	}

	// Log error report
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

	// If there is stack information, record it separately.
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

// ReceiveLogs receive frontend logs
func (h *ErrorHandler) ReceiveLogs(c *gin.Context) {
	var req LogsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.AbortWithAppError(c, utils.ErrCodeInvalidRequest, "Invalid logs format")
		return
	}

	// get user info
	userID := ""
	username := ""
	if uid, exists := c.Get("user_id"); exists {
		userID = uid.(string)
	}
	if uname, exists := c.Get("username"); exists {
		username = uname.(string)
	}

	// get requestID
	requestID := ""
	if rid, exists := c.Get("request_id"); exists {
		requestID = rid.(string)
	}

	// Handle logger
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

		if logEntry.RequestID != "" {
			fields["client_request_id"] = logEntry.RequestID
		}

		loggerEntry := h.logger.WithFields(fields)

		// If there is error, add to logger
		if logEntry.Error != "" {
			loggerEntry = loggerEntry.WithField("client_error", logEntry.Error)
		}

		// Select logEntry level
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
			// Record stack info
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

// GetErrorStats get error statistics
func (h *ErrorHandler) GetErrorStats(c *gin.Context) {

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

// HealthCheck health check
func (h *ErrorHandler) HealthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"success":   true,
		"timestamp": time.Now(),
		"status":    "healthy",
		"version":   "1.0.0",
	})
}
