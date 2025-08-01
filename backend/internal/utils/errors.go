package utils

import (
	"encoding/json"
	"fmt"
	"net/http"
	"runtime"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// ErrorCode 错误代码类型
type ErrorCode string

// 预定义错误代码
const (
	// 通用错误
	ErrCodeInternal        ErrorCode = "INTERNAL_ERROR"
	ErrCodeInvalidRequest  ErrorCode = "INVALID_REQUEST"
	ErrCodeValidation      ErrorCode = "VALIDATION_ERROR"
	ErrCodeNotFound        ErrorCode = "NOT_FOUND"
	ErrCodeConflict        ErrorCode = "CONFLICT"
	ErrCodeForbidden       ErrorCode = "FORBIDDEN"
	ErrCodeUnauthorized    ErrorCode = "UNAUTHORIZED"
	ErrCodeTooManyRequests ErrorCode = "TOO_MANY_REQUESTS"

	// 认证相关错误
	ErrCodeAuthRequired       ErrorCode = "AUTH_REQUIRED"
	ErrCodeInvalidToken       ErrorCode = "INVALID_TOKEN"
	ErrCodeTokenExpired       ErrorCode = "TOKEN_EXPIRED"
	ErrCodeTokenInvalid       ErrorCode = "TOKEN_INVALID"
	ErrCodeInvalidCredentials ErrorCode = "INVALID_CREDENTIALS"
	ErrCodeAccountDisabled    ErrorCode = "ACCOUNT_DISABLED"
	ErrCodeAccountNotVerified ErrorCode = "ACCOUNT_NOT_VERIFIED"

	// 业务逻辑错误
	ErrCodeInsufficientBalance  ErrorCode = "INSUFFICIENT_BALANCE"
	ErrCodeAccountNotFound      ErrorCode = "ACCOUNT_NOT_FOUND"
	ErrCodeTransactionFailed    ErrorCode = "TRANSACTION_FAILED"
	ErrCodeExchangeRateError    ErrorCode = "EXCHANGE_RATE_ERROR"
	ErrCodeCurrencyNotSupported ErrorCode = "CURRENCY_NOT_SUPPORTED"
	ErrCodeExchangeRateNotFound ErrorCode = "EXCHANGE_RATE_NOT_FOUND"

	// 数据库错误
	ErrCodeDatabaseError   ErrorCode = "DATABASE_ERROR"
	ErrCodeRecordNotFound  ErrorCode = "RECORD_NOT_FOUND"
	ErrCodeDuplicateRecord ErrorCode = "DUPLICATE_RECORD"
	ErrCodeDataCorrupted   ErrorCode = "DATA_CORRUPTED"

	// 文件操作错误
	ErrCodeFileNotFound    ErrorCode = "FILE_NOT_FOUND"
	ErrCodeFileUploadError ErrorCode = "FILE_UPLOAD_ERROR"
	ErrCodeFileReadError   ErrorCode = "FILE_READ_ERROR"
	ErrCodeFileWriteError  ErrorCode = "FILE_WRITE_ERROR"

	// 备份恢复错误
	ErrCodeBackupFailed  ErrorCode = "BACKUP_FAILED"
	ErrCodeRestoreFailed ErrorCode = "RESTORE_FAILED"
)

// AppError 应用错误结构
type AppError struct {
	Code       ErrorCode              `json:"code"`
	Message    string                 `json:"message"`
	Details    string                 `json:"details,omitempty"`
	Fields     map[string]interface{} `json:"fields,omitempty"`
	Cause      error                  `json:"-"`
	StackTrace string                 `json:"stack_trace,omitempty"`
	Timestamp  time.Time              `json:"timestamp"`
	RequestID  string                 `json:"request_id,omitempty"`
}

// Error 实现error接口
func (e *AppError) Error() string {
	if e.Details != "" {
		return fmt.Sprintf("%s: %s (%s)", e.Code, e.Message, e.Details)
	}
	return fmt.Sprintf("%s: %s", e.Code, e.Message)
}

// Unwrap 实现errors.Unwrap接口
func (e *AppError) Unwrap() error {
	return e.Cause
}

// NewAppError 创建新的应用错误
func NewAppError(code ErrorCode, message string) *AppError {
	return &AppError{
		Code:       code,
		Message:    message,
		Timestamp:  time.Now(),
		StackTrace: getStackTrace(),
	}
}

// NewAppErrorWithDetails 创建带详细信息的应用错误
func NewAppErrorWithDetails(code ErrorCode, message, details string) *AppError {
	return &AppError{
		Code:       code,
		Message:    message,
		Details:    details,
		Timestamp:  time.Now(),
		StackTrace: getStackTrace(),
	}
}

// NewAppErrorWithCause 创建带原因的应用错误
func NewAppErrorWithCause(code ErrorCode, message string, cause error) *AppError {
	return &AppError{
		Code:       code,
		Message:    message,
		Cause:      cause,
		Details:    cause.Error(),
		Timestamp:  time.Now(),
		StackTrace: getStackTrace(),
	}
}

// NewAppErrorWithFields 创建带字段的应用错误
func NewAppErrorWithFields(code ErrorCode, message string, fields map[string]interface{}) *AppError {
	return &AppError{
		Code:       code,
		Message:    message,
		Fields:     fields,
		Timestamp:  time.Now(),
		StackTrace: getStackTrace(),
	}
}

// WithRequestID 添加请求ID
func (e *AppError) WithRequestID(requestID string) *AppError {
	e.RequestID = requestID
	return e
}

// WithFields 添加字段
func (e *AppError) WithFields(fields map[string]interface{}) *AppError {
	if e.Fields == nil {
		e.Fields = make(map[string]interface{})
	}
	for k, v := range fields {
		e.Fields[k] = v
	}
	return e
}

// WithDetails 添加详细信息
func (e *AppError) WithDetails(details string) *AppError {
	e.Details = details
	return e
}

// ToJSON 转换为JSON
func (e *AppError) ToJSON() string {
	data, _ := json.Marshal(e)
	return string(data)
}

// getStackTrace 获取堆栈跟踪
func getStackTrace() string {
	const depth = 32
	var pcs [depth]uintptr
	n := runtime.Callers(3, pcs[:])
	frames := runtime.CallersFrames(pcs[:n])

	var builder strings.Builder
	for {
		frame, more := frames.Next()
		if !strings.Contains(frame.File, "runtime/") {
			builder.WriteString(fmt.Sprintf("%s:%d %s\n", frame.File, frame.Line, frame.Function))
		}
		if !more {
			break
		}
	}
	return builder.String()
}

// ErrorResponse HTTP错误响应结构
type ErrorResponse struct {
	Error     string                 `json:"error"`
	Code      ErrorCode              `json:"code"`
	Message   string                 `json:"message,omitempty"`
	Details   string                 `json:"details,omitempty"`
	Fields    map[string]interface{} `json:"fields,omitempty"`
	RequestID string                 `json:"request_id,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
}

// ErrorHandlerMiddleware 错误处理中间件
func ErrorHandlerMiddleware(logger Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		// 处理错误
		if len(c.Errors) > 0 {
			err := c.Errors.Last()
			handleError(c, err.Err, logger)
		}
	}
}

// handleError 处理错误
func handleError(c *gin.Context, err error, logger Logger) {
	var appErr *AppError
	var statusCode int
	var response ErrorResponse

	// 获取请求ID
	requestID, _ := c.Get("request_id")
	requestIDStr, _ := requestID.(string)

	// 判断错误类型
	if ae, ok := err.(*AppError); ok {
		appErr = ae
		statusCode = getHTTPStatusFromErrorCode(ae.Code)
	} else {
		// 包装普通错误
		appErr = NewAppErrorWithCause(ErrCodeInternal, "Internal server error", err)
		statusCode = http.StatusInternalServerError
	}

	// 添加请求ID
	if requestIDStr != "" {
		appErr = appErr.WithRequestID(requestIDStr)
	}

	// 构建响应
	response = ErrorResponse{
		Error:     appErr.Error(),
		Code:      appErr.Code,
		Message:   appErr.Message,
		Details:   appErr.Details,
		Fields:    appErr.Fields,
		RequestID: appErr.RequestID,
		Timestamp: appErr.Timestamp,
	}

	// 记录日志
	logFields := map[string]interface{}{
		"error_code":  appErr.Code,
		"status_code": statusCode,
		"request_id":  requestIDStr,
		"method":      c.Request.Method,
		"path":        c.Request.URL.Path,
		"user_agent":  c.Request.UserAgent(),
		"client_ip":   c.ClientIP(),
	}

	if appErr.Fields != nil {
		for k, v := range appErr.Fields {
			logFields["field_"+k] = v
		}
	}

	// 根据错误级别记录日志
	logEntry := logger.WithFields(logFields)
	if appErr.Cause != nil {
		logEntry = logEntry.WithError(appErr.Cause)
	}

	if statusCode >= 500 {
		logEntry.Error("Server error occurred")
	} else if statusCode >= 400 {
		logEntry.Warn("Client error occurred")
	}

	// 在生产环境中隐藏内部错误详情
	if gin.Mode() == gin.ReleaseMode && statusCode >= 500 {
		response.Details = ""
		response.Fields = nil
		if appErr.Code == ErrCodeInternal {
			response.Message = "An internal error occurred"
		}
	}

	c.JSON(statusCode, response)
}

// getHTTPStatusFromErrorCode 根据错误代码获取HTTP状态码
func getHTTPStatusFromErrorCode(code ErrorCode) int {
	switch code {
	case ErrCodeInvalidRequest, ErrCodeValidation:
		return http.StatusBadRequest
	case ErrCodeUnauthorized, ErrCodeAuthRequired, ErrCodeInvalidToken, ErrCodeTokenExpired, ErrCodeInvalidCredentials:
		return http.StatusUnauthorized
	case ErrCodeForbidden:
		return http.StatusForbidden
	case ErrCodeNotFound, ErrCodeRecordNotFound, ErrCodeAccountNotFound, ErrCodeFileNotFound:
		return http.StatusNotFound
	case ErrCodeConflict, ErrCodeDuplicateRecord:
		return http.StatusConflict
	case ErrCodeInsufficientBalance, ErrCodeTransactionFailed, ErrCodeExchangeRateError:
		return http.StatusUnprocessableEntity
	case ErrCodeFileUploadError, ErrCodeFileReadError, ErrCodeFileWriteError:
		return http.StatusBadRequest
	default:
		return http.StatusInternalServerError
	}
}

// AbortWithError 中止请求并返回错误
func AbortWithError(c *gin.Context, err *AppError) {
	c.Error(err)
	c.Abort()
}

// AbortWithAppError 中止请求并返回应用错误
func AbortWithAppError(c *gin.Context, code ErrorCode, message string) {
	err := NewAppError(code, message)
	AbortWithError(c, err)
}

// AbortWithAppErrorAndDetails 中止请求并返回带详细信息的应用错误
func AbortWithAppErrorAndDetails(c *gin.Context, code ErrorCode, message, details string) {
	err := NewAppErrorWithDetails(code, message, details)
	AbortWithError(c, err)
}

// RecoveryMiddleware 恢复中间件
func RecoveryMiddleware(logger Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if r := recover(); r != nil {
				// 记录panic日志
				fields := map[string]interface{}{
					"panic":      r,
					"method":     c.Request.Method,
					"path":       c.Request.URL.Path,
					"user_agent": c.Request.UserAgent(),
					"client_ip":  c.ClientIP(),
				}

				if requestID, exists := c.Get("request_id"); exists {
					fields["request_id"] = requestID
				}

				logger.WithFields(fields).Error("Panic recovered")

				// 创建内部错误
				err := NewAppError(ErrCodeInternal, "Internal server error")
				if requestID, exists := c.Get("request_id"); exists {
					if requestIDStr, ok := requestID.(string); ok {
						err = err.WithRequestID(requestIDStr)
					}
				}

				c.Error(err)
				c.Abort()
			}
		}()
		c.Next()
	}
}

// ValidationError 验证错误
type ValidationError struct {
	Field   string `json:"field"`
	Tag     string `json:"tag"`
	Value   string `json:"value"`
	Message string `json:"message"`
}

// NewValidationError 创建验证错误
func NewValidationError(field, tag, value, message string) *ValidationError {
	return &ValidationError{
		Field:   field,
		Tag:     tag,
		Value:   value,
		Message: message,
	}
}

// HandleValidationErrors 处理验证错误
func HandleValidationErrors(c *gin.Context, validationErrors []ValidationError) {
	fields := make(map[string]interface{})
	for _, ve := range validationErrors {
		fields[ve.Field] = ve.Message
	}

	err := NewAppErrorWithFields(ErrCodeValidation, "Validation failed", fields)
	AbortWithError(c, err)
}

// WrapDatabaseError 包装数据库错误
func WrapDatabaseError(err error) *AppError {
	if err == nil {
		return nil
	}

	errStr := err.Error()

	// 检查常见的数据库错误
	if strings.Contains(errStr, "duplicate key") || strings.Contains(errStr, "UNIQUE constraint") {
		return NewAppErrorWithCause(ErrCodeDuplicateRecord, "Record already exists", err)
	}

	if strings.Contains(errStr, "record not found") || strings.Contains(errStr, "no rows") {
		return NewAppErrorWithCause(ErrCodeRecordNotFound, "Record not found", err)
	}

	if strings.Contains(errStr, "foreign key constraint") {
		return NewAppErrorWithCause(ErrCodeConflict, "Foreign key constraint violation", err)
	}

	return NewAppErrorWithCause(ErrCodeDatabaseError, "Database operation failed", err)
}

// WrapFileError 包装文件错误
func WrapFileError(err error, operation string) *AppError {
	if err == nil {
		return nil
	}

	errStr := err.Error()

	if strings.Contains(errStr, "no such file") || strings.Contains(errStr, "cannot find") {
		return NewAppErrorWithCause(ErrCodeFileNotFound, fmt.Sprintf("File %s failed: file not found", operation), err)
	}

	if strings.Contains(errStr, "permission denied") {
		return NewAppErrorWithCause(ErrCodeForbidden, fmt.Sprintf("File %s failed: permission denied", operation), err)
	}

	switch operation {
	case "read":
		return NewAppErrorWithCause(ErrCodeFileReadError, "File read failed", err)
	case "write":
		return NewAppErrorWithCause(ErrCodeFileWriteError, "File write failed", err)
	case "upload":
		return NewAppErrorWithCause(ErrCodeFileUploadError, "File upload failed", err)
	default:
		return NewAppErrorWithCause(ErrCodeInternal, fmt.Sprintf("File %s failed", operation), err)
	}
}

// 预定义的常用错误
var (
	ErrInternal        = NewAppError(ErrCodeInternal, "Internal server error")
	ErrInvalidRequest  = NewAppError(ErrCodeInvalidRequest, "Invalid request")
	ErrValidation      = NewAppError(ErrCodeValidation, "Validation failed")
	ErrNotFound        = NewAppError(ErrCodeNotFound, "Resource not found")
	ErrUnauthorized    = NewAppError(ErrCodeUnauthorized, "Unauthorized")
	ErrForbidden       = NewAppError(ErrCodeForbidden, "Forbidden")
	ErrConflict        = NewAppError(ErrCodeConflict, "Resource conflict")
	ErrTooManyRequests = NewAppError(ErrCodeTooManyRequests, "Too many requests")

	ErrInvalidCredentials = NewAppError(ErrCodeInvalidCredentials, "Invalid credentials")
	ErrTokenExpired       = NewAppError(ErrCodeTokenExpired, "Token expired")
	ErrTokenInvalid       = NewAppError(ErrCodeTokenInvalid, "Invalid token")
	ErrAccountDisabled    = NewAppError(ErrCodeAccountDisabled, "Account disabled")
	ErrAccountNotVerified = NewAppError(ErrCodeAccountNotVerified, "Account not verified")

	ErrInsufficientBalance  = NewAppError(ErrCodeInsufficientBalance, "Insufficient balance")
	ErrAccountNotFound      = NewAppError(ErrCodeAccountNotFound, "Account not found")
	ErrTransactionFailed    = NewAppError(ErrCodeTransactionFailed, "Transaction failed")
	ErrCurrencyNotSupported = NewAppError(ErrCodeCurrencyNotSupported, "Currency not supported")
	ErrExchangeRateNotFound = NewAppError(ErrCodeExchangeRateNotFound, "Exchange rate not found")

	ErrDatabaseError = NewAppError(ErrCodeDatabaseError, "Database error")
	ErrDataCorrupted = NewAppError(ErrCodeDataCorrupted, "Data corrupted")
	ErrBackupFailed  = NewAppError(ErrCodeBackupFailed, "Backup failed")
	ErrRestoreFailed = NewAppError(ErrCodeRestoreFailed, "Restore failed")
)
