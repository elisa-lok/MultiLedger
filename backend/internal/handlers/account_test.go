package handlers

import (
	"bytes"
	"encoding/json"
	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/services"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func setupTestRouter() (*gin.Engine, *gorm.DB) {
	// 设置测试模式
	gin.SetMode(gin.TestMode)

	// 创建内存数据库
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	if err != nil {
		panic("failed to connect database")
	}

	// 自动迁移
	db.AutoMigrate(&models.Account{}, &models.Transaction{}, &models.Category{}, &models.ExchangeRate{}, &models.UserSetting{})

	// 创建路由
	r := gin.New()
	accountHandler := NewAccountHandler(db)

	api := r.Group("/api")
	accounts := api.Group("/accounts")
	{
		accounts.GET("", accountHandler.GetAccounts)
		accounts.POST("", accountHandler.CreateAccount)
		accounts.GET("/summary", accountHandler.GetAccountSummary)
		accounts.GET("/:id", accountHandler.GetAccount)
		accounts.PUT("/:id", accountHandler.UpdateAccount)
		accounts.DELETE("/:id", accountHandler.DeleteAccount)
		accounts.GET("/:id/balance", accountHandler.GetAccountBalance)
		accounts.PUT("/:id/balance", accountHandler.UpdateAccountBalance)
		accounts.POST("/transfer", accountHandler.Transfer)
	}

	return r, db
}

func TestAccountHandler_CreateAccount(t *testing.T) {
	router, _ := setupTestRouter()

	// 准备请求数据
	accountData := map[string]interface{}{
		"name":        "测试账户",
		"type":        "checking",
		"currency":    "CNY",
		"balance":     1000.00,
		"description": "这是一个测试账户",
	}

	jsonData, _ := json.Marshal(accountData)

	// 创建请求
	req, _ := http.NewRequest("POST", "/api/accounts", bytes.NewBuffer(jsonData))
	req.Header.Set("Content-Type", "application/json")

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusCreated {
		t.Errorf("Expected status %d, got %d", http.StatusCreated, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "账户创建成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}

	// 验证返回的数据
	data := response["data"].(map[string]interface{})
	if data["name"] != "测试账户" {
		t.Errorf("Expected name '测试账户', got %v", data["name"])
	}
}

func TestAccountHandler_GetAccounts(t *testing.T) {
	router, db := setupTestRouter()

	// 创建测试数据
	accountService := services.NewAccountService(db)
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	accountService.CreateAccount(account)

	// 创建请求
	req, _ := http.NewRequest("GET", "/api/accounts", nil)

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "获取账户列表成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}

	// 验证数据
	data := response["data"].([]interface{})
	if len(data) != 1 {
		t.Errorf("Expected 1 account, got %d", len(data))
	}
}

func TestAccountHandler_GetAccount(t *testing.T) {
	router, db := setupTestRouter()

	// 创建测试数据
	accountService := services.NewAccountService(db)
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	accountService.CreateAccount(account)

	// 创建请求
	req, _ := http.NewRequest("GET", "/api/accounts/"+account.ID, nil)

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "获取账户成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}

	// 验证数据
	data := response["data"].(map[string]interface{})
	if data["name"] != "测试账户" {
		t.Errorf("Expected name '测试账户', got %v", data["name"])
	}
}

func TestAccountHandler_UpdateAccount(t *testing.T) {
	router, db := setupTestRouter()

	// 创建测试数据
	accountService := services.NewAccountService(db)
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	accountService.CreateAccount(account)

	// 准备更新数据
	updateData := map[string]interface{}{
		"name":        "更新后的账户",
		"description": "更新后的描述",
		"balance":     2000.00,
	}

	jsonData, _ := json.Marshal(updateData)

	// 创建请求
	req, _ := http.NewRequest("PUT", "/api/accounts/"+account.ID, bytes.NewBuffer(jsonData))
	req.Header.Set("Content-Type", "application/json")

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "账户更新成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}

	// 验证数据
	data := response["data"].(map[string]interface{})
	if data["name"] != "更新后的账户" {
		t.Errorf("Expected name '更新后的账户', got %v", data["name"])
	}
}

func TestAccountHandler_DeleteAccount(t *testing.T) {
	router, db := setupTestRouter()

	// 创建测试数据
	accountService := services.NewAccountService(db)
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	accountService.CreateAccount(account)

	// 创建请求
	req, _ := http.NewRequest("DELETE", "/api/accounts/"+account.ID, nil)

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "账户删除成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}
}

func TestAccountHandler_Transfer(t *testing.T) {
	router, db := setupTestRouter()

	// 创建测试数据
	accountService := services.NewAccountService(db)

	fromAccount := &models.Account{
		Name:     "源账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	accountService.CreateAccount(fromAccount)

	toAccount := &models.Account{
		Name:     "目标账户",
		Type:     models.AccountTypeSavings,
		Currency: "CNY",
		Balance:  500.00,
	}
	accountService.CreateAccount(toAccount)

	// 准备转账数据
	transferData := map[string]interface{}{
		"from_account_id": fromAccount.ID,
		"to_account_id":   toAccount.ID,
		"amount":          200.00,
		"description":     "测试转账",
	}

	jsonData, _ := json.Marshal(transferData)

	// 创建请求
	req, _ := http.NewRequest("POST", "/api/accounts/transfer", bytes.NewBuffer(jsonData))
	req.Header.Set("Content-Type", "application/json")

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "转账成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}

	// 验证账户余额
	fromBalance, _ := accountService.GetAccountBalance(fromAccount.ID)
	toBalance, _ := accountService.GetAccountBalance(toAccount.ID)

	if fromBalance != 800.00 {
		t.Errorf("Expected from account balance 800.00, got %v", fromBalance)
	}

	if toBalance != 700.00 {
		t.Errorf("Expected to account balance 700.00, got %v", toBalance)
	}
}

func TestAccountHandler_GetAccountSummary(t *testing.T) {
	router, db := setupTestRouter()

	// 创建测试数据
	accountService := services.NewAccountService(db)

	accounts := []*models.Account{
		{Name: "支票账户1", Type: models.AccountTypeChecking, Currency: "CNY", Balance: 1000.00},
		{Name: "支票账户2", Type: models.AccountTypeChecking, Currency: "CNY", Balance: 2000.00},
		{Name: "储蓄账户", Type: models.AccountTypeSavings, Currency: "USD", Balance: 500.00},
	}

	for _, account := range accounts {
		accountService.CreateAccount(account)
	}

	// 创建请求
	req, _ := http.NewRequest("GET", "/api/accounts/summary?base_currency=CNY", nil)

	// 执行请求
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// 验证响应
	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}

	var response map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &response)

	if response["message"] != "获取账户汇总成功" {
		t.Errorf("Expected success message, got %v", response["message"])
	}

	// 验证数据
	data := response["data"].(map[string]interface{})
	totalAccounts := data["total_accounts"].(float64)
	if totalAccounts != 3 {
		t.Errorf("Expected 3 total accounts, got %v", totalAccounts)
	}
}

func TestAccountHandler_ValidationErrors(t *testing.T) {
	router, _ := setupTestRouter()

	tests := []struct {
		name           string
		method         string
		url            string
		data           map[string]interface{}
		expectedStatus int
	}{
		{
			name:   "create account with empty name",
			method: "POST",
			url:    "/api/accounts",
			data: map[string]interface{}{
				"name":     "",
				"type":     "checking",
				"currency": "CNY",
			},
			expectedStatus: http.StatusBadRequest,
		},
		{
			name:   "create account with invalid type",
			method: "POST",
			url:    "/api/accounts",
			data: map[string]interface{}{
				"name":     "测试账户",
				"type":     "invalid",
				"currency": "CNY",
			},
			expectedStatus: http.StatusBadRequest,
		},
		{
			name:   "create account with invalid currency",
			method: "POST",
			url:    "/api/accounts",
			data: map[string]interface{}{
				"name":     "测试账户",
				"type":     "checking",
				"currency": "INVALID",
			},
			expectedStatus: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			jsonData, _ := json.Marshal(tt.data)
			req, _ := http.NewRequest(tt.method, tt.url, bytes.NewBuffer(jsonData))
			req.Header.Set("Content-Type", "application/json")

			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			if w.Code != tt.expectedStatus {
				t.Errorf("Expected status %d, got %d", tt.expectedStatus, w.Code)
			}
		})
	}
}
