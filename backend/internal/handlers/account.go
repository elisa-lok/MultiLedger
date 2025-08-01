package handlers

import (
	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/services"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
)

type AccountHandler struct {
	accountService *services.AccountService
	validator      *validator.Validate
}

func NewAccountHandler(accountService *services.AccountService) *AccountHandler {
	return &AccountHandler{
		accountService: accountService,
		validator:      validator.New(),
	}
}

// GetAccounts 获取账户列表
func (h *AccountHandler) GetAccounts(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	// 解析查询参数
	isActiveStr := c.Query("is_active")
	var isActive *bool
	if isActiveStr != "" {
		if active, err := strconv.ParseBool(isActiveStr); err == nil {
			isActive = &active
		}
	}

	accounts, err := h.accountService.GetAccountsByUserID(userID, isActive)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "获取账户列表失败: " + err.Error(),
			"code":  "FETCH_ACCOUNTS_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "获取账户列表成功",
		"data":    accounts,
	})
}

// CreateAccount 创建账户
func (h *AccountHandler) CreateAccount(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req models.AccountCreateRequest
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

	account, err := h.accountService.CreateAccount(&req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "创建账户失败: " + err.Error(),
			"code":  "CREATE_ACCOUNT_FAILED",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "账户创建成功",
		"data":    account,
	})
}

// GetAccount 获取单个账户
func (h *AccountHandler) GetAccount(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	accountID := c.Param("id")
	if accountID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "账户ID不能为空",
			"code":  "MISSING_ACCOUNT_ID",
		})
		return
	}

	account, err := h.accountService.GetAccountByID(accountID, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "获取账户失败: " + err.Error(),
			"code":  "ACCOUNT_NOT_FOUND",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "获取账户成功",
		"data":    account,
	})
}

// UpdateAccount 更新账户
func (h *AccountHandler) UpdateAccount(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	accountID := c.Param("id")
	if accountID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "账户ID不能为空",
			"code":  "MISSING_ACCOUNT_ID",
		})
		return
	}

	var req models.AccountUpdateRequest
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

	account, err := h.accountService.UpdateAccount(accountID, &req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "更新账户失败: " + err.Error(),
			"code":  "UPDATE_ACCOUNT_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "账户更新成功",
		"data":    account,
	})
}

// DeleteAccount 删除账户
func (h *AccountHandler) DeleteAccount(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	accountID := c.Param("id")
	if accountID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "账户ID不能为空",
			"code":  "MISSING_ACCOUNT_ID",
		})
		return
	}

	err := h.accountService.DeleteAccount(accountID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "删除账户失败: " + err.Error(),
			"code":  "DELETE_ACCOUNT_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "账户删除成功",
	})
}

// Transfer 账户间转账
func (h *AccountHandler) Transfer(c *gin.Context) {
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

	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	transaction, err := h.accountService.Transfer(&req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "转账失败: " + err.Error(),
			"code":  "TRANSFER_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "转账成功",
		"data":    transaction,
	})
}

// GetAccountSummary 获取账户汇总信息
func (h *AccountHandler) GetAccountSummary(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	summary, err := h.accountService.GetAccountSummary(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "获取账户汇总失败: " + err.Error(),
			"code":  "GET_SUMMARY_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "获取账户汇总成功",
		"data":    summary,
	})
}

// GetAccountBalance 获取账户余额
func (h *AccountHandler) GetAccountBalance(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	accountID := c.Param("id")
	if accountID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "账户ID不能为空",
			"code":  "MISSING_ACCOUNT_ID",
		})
		return
	}

	balance, err := h.accountService.GetAccountBalance(accountID, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "获取账户余额失败: " + err.Error(),
			"code":  "GET_BALANCE_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "获取账户余额成功",
		"data": gin.H{
			"account_id": accountID,
			"balance":    balance,
		},
	})
}

// UpdateAccountBalance 更新账户余额
func (h *AccountHandler) UpdateAccountBalance(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	accountID := c.Param("id")
	if accountID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "账户ID不能为空",
			"code":  "MISSING_ACCOUNT_ID",
		})
		return
	}

	var req struct {
		Balance float64 `json:"balance" validate:"gte=0"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	err := h.accountService.UpdateAccountBalance(accountID, req.Balance, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "更新账户余额失败: " + err.Error(),
			"code":  "UPDATE_BALANCE_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "账户余额更新成功",
	})
}
