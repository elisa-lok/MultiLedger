package middleware

import (
	"fmt"
	"net/http"
	"runtime/debug"
	"time"

	"multi-currency-accounting/internal/utils"

	"github.com/gin-gonic/gin"
)

// ErrorResponse 错误响应结构
type ErrorResponse struct {
	Error     string                 `json:"error"`
	Code      string                 `json:"code"`
	Message   string                 `json:"message"`
	Details   map[string]interface{} `json:"details,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
	RequestID string                 `json:"request_id,omitempty"`
}

// ErrorHandlerMiddleware 错误处理中间件
func ErrorHandlerMiddleware(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if recovered := recover(); recovered != nil {
				// 记录panic
				logger.Errorf("HTTP request panic: %v", recovered)

				// 获取请求信息
				requestID := c.GetString("request_id")
				userID, _ := GetCurrentUserID(c)

				// 记录详细错误信息
				logger.WithFields(map[string]interface{}{
					"request_id": requestID,
					"user_id":    userID,
					"method":     c.Request.Method,
					"path":       c.Request.URL.Path,
					"client_ip":  c.ClientIP(),
					"user_agent": c.Request.UserAgent(),
					"stack":      string(debug.Stack()),
				}).Error("Panic recovered in HTTP handler")

				// 返回500错误
				errorResponse := ErrorResponse{
					Error:     "Internal Server Error",
					Code:      "INTERNAL_SERVER_ERROR",
					Message:   "服务器内部错误，请稍后重试",
					Timestamp: time.Now(),
					RequestID: requestID,
				}

				c.JSON(http.StatusInternalServerError, errorResponse)
				c.Abort()
			}
		}()

		c.Next()

		// 处理错误
		if len(c.Errors) > 0 {
			handleErrors(c, logger)
		}
	}
}

// handleErrors 处理错误
func handleErrors(c *gin.Context, logger utils.Logger) {
	requestID := c.GetString("request_id")
	userID, _ := GetCurrentUserID(c)

	// 获取最后一个错误
	lastError := c.Errors.Last()

	// 记录错误
	logger.WithFields(map[string]interface{}{
		"request_id": requestID,
		"user_id":    userID,
		"method":     c.Request.Method,
		"path":       c.Request.URL.Path,
		"client_ip":  c.ClientIP(),
		"user_agent": c.Request.UserAgent(),
		"error_type": lastError.Type,
	}).WithError(lastError.Err).Error("HTTP request error")

	// 根据错误类型返回相应的HTTP状态码和错误信息
	var statusCode int
	var errorResponse ErrorResponse

	switch lastError.Type {
	case gin.ErrorTypeBind:
		statusCode = http.StatusBadRequest
		errorResponse = ErrorResponse{
			Error:     "Bad Request",
			Code:      "INVALID_REQUEST",
			Message:   "请求参数格式错误",
			Timestamp: time.Now(),
			RequestID: requestID,
		}
	case gin.ErrorTypePublic:
		statusCode = http.StatusBadRequest
		errorResponse = ErrorResponse{
			Error:     "Bad Request",
			Code:      "BAD_REQUEST",
			Message:   lastError.Error(),
			Timestamp: time.Now(),
			RequestID: requestID,
		}
	default:
		statusCode = http.StatusInternalServerError
		errorResponse = ErrorResponse{
			Error:     "Internal Server Error",
			Code:      "INTERNAL_SERVER_ERROR",
			Message:   "服务器内部错误，请稍后重试",
			Timestamp: time.Now(),
			RequestID: requestID,
		}
	}

	c.JSON(statusCode, errorResponse)
}

// ValidationErrorMiddleware 验证错误中间件
func ValidationErrorMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		// 检查是否有验证错误
		if len(c.Errors) > 0 {
			for _, err := range c.Errors {
				if err.Type == gin.ErrorTypeBind {
					requestID := c.GetString("request_id")

					errorResponse := ErrorResponse{
						Error:   "Validation Error",
						Code:    "VALIDATION_ERROR",
						Message: "请求参数验证失败",
						Details: map[string]interface{}{
							"validation_error": err.Error(),
						},
						Timestamp: time.Now(),
						RequestID: requestID,
					}

					c.JSON(http.StatusBadRequest, errorResponse)
					c.Abort()
					return
				}
			}
		}
	}
}

// NotFoundHandler 404处理器
func NotFoundHandler(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		requestID := c.GetString("request_id")

		// 记录404请求
		logger.WithFields(map[string]interface{}{
			"request_id": requestID,
			"method":     c.Request.Method,
			"path":       c.Request.URL.Path,
			"client_ip":  c.ClientIP(),
			"user_agent": c.Request.UserAgent(),
		}).Warn("404 Not Found")

		errorResponse := ErrorResponse{
			Error:     "Not Found",
			Code:      "NOT_FOUND",
			Message:   "请求的资源不存在",
			Timestamp: time.Now(),
			RequestID: requestID,
		}

		c.JSON(http.StatusNotFound, errorResponse)
	}
}

// MethodNotAllowedHandler 405处理器
func MethodNotAllowedHandler(logger utils.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		requestID := c.GetString("request_id")

		// 记录405请求
		logger.WithFields(map[string]interface{}{
			"request_id": requestID,
			"method":     c.Request.Method,
			"path":       c.Request.URL.Path,
			"client_ip":  c.ClientIP(),
			"user_agent": c.Request.UserAgent(),
		}).Warn("405 Method Not Allowed")

		errorResponse := ErrorResponse{
			Error:     "Method Not Allowed",
			Code:      "METHOD_NOT_ALLOWED",
			Message:   "请求方法不被允许",
			Timestamp: time.Now(),
			RequestID: requestID,
		}

		c.JSON(http.StatusMethodNotAllowed, errorResponse)
	}
}

// BusinessError 业务错误
type BusinessError struct {
	Code    string                 `json:"code"`
	Message string                 `json:"message"`
	Details map[string]interface{} `json:"details,omitempty"`
}

// Error 实现error接口
func (e *BusinessError) Error() string {
	return fmt.Sprintf("[%s] %s", e.Code, e.Message)
}

// NewBusinessError 创建业务错误
func NewBusinessError(code, message string, details map[string]interface{}) *BusinessError {
	return &BusinessError{
		Code:    code,
		Message: message,
		Details: details,
	}
}

// HandleBusinessError 处理业务错误
func HandleBusinessError(c *gin.Context, err *BusinessError) {
	requestID := c.GetString("request_id")

	errorResponse := ErrorResponse{
		Error:     "Business Error",
		Code:      err.Code,
		Message:   err.Message,
		Details:   err.Details,
		Timestamp: time.Now(),
		RequestID: requestID,
	}

	// 根据错误代码确定HTTP状态码
	statusCode := getStatusCodeFromErrorCode(err.Code)

	c.JSON(statusCode, errorResponse)
}

// getStatusCodeFromErrorCode 根据错误代码获取HTTP状态码
func getStatusCodeFromErrorCode(code string) int {
	switch code {
	case "INVALID_REQUEST", "VALIDATION_ERROR", "MISSING_PARAMETER":
		return http.StatusBadRequest
	case "UNAUTHORIZED", "INVALID_TOKEN", "TOKEN_EXPIRED":
		return http.StatusUnauthorized
	case "FORBIDDEN", "INSUFFICIENT_PRIVILEGES", "ACCESS_DENIED":
		return http.StatusForbidden
	case "NOT_FOUND", "RESOURCE_NOT_FOUND", "USER_NOT_FOUND":
		return http.StatusNotFound
	case "CONFLICT", "DUPLICATE_RESOURCE", "RESOURCE_EXISTS":
		return http.StatusConflict
	case "UNPROCESSABLE_ENTITY", "INVALID_STATE":
		return http.StatusUnprocessableEntity
	case "TOO_MANY_REQUESTS", "RATE_LIMIT_EXCEEDED":
		return http.StatusTooManyRequests
	default:
		return http.StatusInternalServerError
	}
}

// DatabaseErrorHandler 数据库错误处理
func HandleDatabaseError(c *gin.Context, err error, operation string) {
	requestID := c.GetString("request_id")
	userID, _ := GetCurrentUserID(c)

	// 记录数据库错误
	logger := utils.GetLogger()
	logger.WithFields(map[string]interface{}{
		"request_id": requestID,
		"user_id":    userID,
		"operation":  operation,
	}).WithError(err).Error("Database operation failed")

	// 根据错误类型返回不同的响应
	var errorResponse ErrorResponse

	errorMsg := err.Error()
	switch {
	case contains(errorMsg, "duplicate key"):
		errorResponse = ErrorResponse{
			Error:     "Conflict",
			Code:      "DUPLICATE_RESOURCE",
			Message:   "资源已存在",
			Timestamp: time.Now(),
			RequestID: requestID,
		}
		c.JSON(http.StatusConflict, errorResponse)
	case contains(errorMsg, "foreign key constraint"):
		errorResponse = ErrorResponse{
			Error:     "Bad Request",
			Code:      "INVALID_REFERENCE",
			Message:   "引用的资源不存在",
			Timestamp: time.Now(),
			RequestID: requestID,
		}
		c.JSON(http.StatusBadRequest, errorResponse)
	case contains(errorMsg, "record not found"):
		errorResponse = ErrorResponse{
			Error:     "Not Found",
			Code:      "RESOURCE_NOT_FOUND",
			Message:   "请求的资源不存在",
			Timestamp: time.Now(),
			RequestID: requestID,
		}
		c.JSON(http.StatusNotFound, errorResponse)
	default:
		errorResponse = ErrorResponse{
			Error:     "Internal Server Error",
			Code:      "DATABASE_ERROR",
			Message:   "数据库操作失败，请稍后重试",
			Timestamp: time.Now(),
			RequestID: requestID,
		}
		c.JSON(http.StatusInternalServerError, errorResponse)
	}
}

// contains 检查字符串是否包含子字符串（忽略大小写）
func contains(s, substr string) bool {
	return len(s) >= len(substr) &&
		(s == substr ||
			len(s) > len(substr) &&
				(s[:len(substr)] == substr ||
					s[len(s)-len(substr):] == substr ||
					containsSubstring(s, substr)))
}

func containsSubstring(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
