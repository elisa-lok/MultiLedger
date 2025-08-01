package handlers

import (
	"net/http"
	"strconv"
	"time"

	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
)

// TransactionHandler 交易处理器
type TransactionHandler struct {
	transactionService *services.TransactionService
	validator          *validator.Validate
}

// NewTransactionHandler 创建交易处理器
func NewTransactionHandler(transactionService *services.TransactionService) *TransactionHandler {
	return &TransactionHandler{
		transactionService: transactionService,
		validator:          validator.New(),
	}
}

// CreateTransaction 创建交易
func (h *TransactionHandler) CreateTransaction(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req models.TransactionCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	// 验证请求数据
	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 创建交易
	transaction, err := h.transactionService.CreateTransaction(&req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "CREATE_FAILED",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "交易创建成功",
		"data":    transaction,
	})
}

// GetTransaction 获取交易详情
func (h *TransactionHandler) GetTransaction(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "交易ID不能为空",
			"code":  "MISSING_ID",
		})
		return
	}

	transaction, err := h.transactionService.GetTransactionByID(id, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": err.Error(),
			"code":  "NOT_FOUND",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": transaction,
	})
}

// UpdateTransaction 更新交易
func (h *TransactionHandler) UpdateTransaction(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "交易ID不能为空",
			"code":  "MISSING_ID",
		})
		return
	}

	var req models.TransactionUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	// 验证请求数据
	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 更新交易
	transaction, err := h.transactionService.UpdateTransaction(id, &req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "UPDATE_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "交易更新成功",
		"data":    transaction,
	})
}

// DeleteTransaction 删除交易
func (h *TransactionHandler) DeleteTransaction(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "交易ID不能为空",
			"code":  "MISSING_ID",
		})
		return
	}

	if err := h.transactionService.DeleteTransaction(id, userID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "DELETE_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "交易删除成功",
	})
}

// SearchTransactions 搜索交易
func (h *TransactionHandler) SearchTransactions(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	// 解析查询参数
	req := models.TransactionSearchRequest{
		Page:     1,
		PageSize: 20,
	}

	// 解析分页参数
	if page := c.Query("page"); page != "" {
		if p, err := strconv.Atoi(page); err == nil && p > 0 {
			req.Page = p
		}
	}
	if pageSize := c.Query("page_size"); pageSize != "" {
		if ps, err := strconv.Atoi(pageSize); err == nil && ps > 0 && ps <= 100 {
			req.PageSize = ps
		}
	}

	// 解析其他查询参数
	if transactionType := c.Query("type"); transactionType != "" {
		t := models.TransactionType(transactionType)
		req.Type = &t
	}
	if category := c.Query("category"); category != "" {
		req.Category = &category
	}
	if accountID := c.Query("account_id"); accountID != "" {
		req.AccountID = &accountID
	}
	if memberID := c.Query("member_id"); memberID != "" {
		req.MemberID = &memberID
	}
	if startDate := c.Query("start_date"); startDate != "" {
		if sd, err := time.Parse("2006-01-02", startDate); err == nil {
			req.StartDate = &sd
		}
	}
	if endDate := c.Query("end_date"); endDate != "" {
		if ed, err := time.Parse("2006-01-02", endDate); err == nil {
			req.EndDate = &ed
		}
	}
	if minAmount := c.Query("min_amount"); minAmount != "" {
		if ma, err := strconv.ParseFloat(minAmount, 64); err == nil {
			req.MinAmount = &ma
		}
	}
	if maxAmount := c.Query("max_amount"); maxAmount != "" {
		if ma, err := strconv.ParseFloat(maxAmount, 64); err == nil {
			req.MaxAmount = &ma
		}
	}
	if currency := c.Query("currency"); currency != "" {
		req.Currency = &currency
	}
	if description := c.Query("description"); description != "" {
		req.Description = &description
	}
	if sortBy := c.Query("sort_by"); sortBy != "" {
		req.SortBy = sortBy
	}
	if sortOrder := c.Query("sort_order"); sortOrder != "" {
		req.SortOrder = sortOrder
	}

	// 搜索交易
	transactions, total, err := h.transactionService.SearchTransactions(&req, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
			"code":  "SEARCH_FAILED",
		})
		return
	}

	// 计算分页信息
	totalPages := (int(total) + req.PageSize - 1) / req.PageSize

	c.JSON(http.StatusOK, gin.H{
		"data": transactions,
		"pagination": gin.H{
			"page":        req.Page,
			"page_size":   req.PageSize,
			"total":       total,
			"total_pages": totalPages,
		},
	})
}

// Transfer 转账
func (h *TransactionHandler) Transfer(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req models.TransferRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	// 验证请求数据
	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 执行转账
	transaction, err := h.transactionService.Transfer(&req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "TRANSFER_FAILED",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "转账成功",
		"data":    transaction,
	})
}

// Refund 退款
func (h *TransactionHandler) Refund(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req models.RefundRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	// 验证请求数据
	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 执行退款
	transaction, err := h.transactionService.Refund(&req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "REFUND_FAILED",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "退款成功",
		"data":    transaction,
	})
}
