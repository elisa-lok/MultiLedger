package services

import (
	"multi-currency-accounting/internal/models"
	"testing"
	"time"
)

func TestTransactionService_CreateTransaction(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建收入交易
	transaction := &models.Transaction{
		Amount:      500.00,
		Currency:    "CNY",
		Type:        models.TransactionTypeIncome,
		Category:    "工资",
		AccountID:   account.ID,
		Description: "测试收入",
		Date:        time.Now(),
	}

	err = service.CreateTransaction(transaction)
	if err != nil {
		t.Errorf("CreateTransaction() error = %v", err)
	}

	// 验证账户余额更新
	balance, err := accountService.GetAccountBalance(account.ID)
	if err != nil {
		t.Errorf("GetAccountBalance() error = %v", err)
	}

	expected := 1500.00
	if balance != expected {
		t.Errorf("Account balance = %v, want %v", balance, expected)
	}
}

func TestTransactionService_CreateExpenseTransaction(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建支出交易
	transaction := &models.Transaction{
		Amount:      300.00,
		Currency:    "CNY",
		Type:        models.TransactionTypeExpense,
		Category:    "餐饮",
		AccountID:   account.ID,
		Description: "测试支出",
		Date:        time.Now(),
	}

	err = service.CreateTransaction(transaction)
	if err != nil {
		t.Errorf("CreateTransaction() error = %v", err)
	}

	// 验证账户余额更新
	balance, err := accountService.GetAccountBalance(account.ID)
	if err != nil {
		t.Errorf("GetAccountBalance() error = %v", err)
	}

	expected := 700.00
	if balance != expected {
		t.Errorf("Account balance = %v, want %v", balance, expected)
	}
}

func TestTransactionService_GetTransactionByID(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建测试交易
	transaction := &models.Transaction{
		Amount:      500.00,
		Currency:    "CNY",
		Type:        models.TransactionTypeIncome,
		Category:    "工资",
		AccountID:   account.ID,
		Description: "测试收入",
		Date:        time.Now(),
	}

	err = service.CreateTransaction(transaction)
	if err != nil {
		t.Fatalf("Failed to create test transaction: %v", err)
	}

	// 获取交易
	found, err := service.GetTransactionByID(transaction.ID)
	if err != nil {
		t.Errorf("GetTransactionByID() error = %v", err)
	}

	if found.Amount != transaction.Amount {
		t.Errorf("Transaction amount = %v, want %v", found.Amount, transaction.Amount)
	}

	if found.Account.ID != account.ID {
		t.Errorf("Transaction account ID = %v, want %v", found.Account.ID, account.ID)
	}
}

func TestTransactionService_GetTransactions(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建多个测试交易
	transactions := []*models.Transaction{
		{
			Amount:      500.00,
			Currency:    "CNY",
			Type:        models.TransactionTypeIncome,
			Category:    "工资",
			AccountID:   account.ID,
			Description: "测试收入1",
			Date:        time.Now(),
		},
		{
			Amount:      300.00,
			Currency:    "CNY",
			Type:        models.TransactionTypeExpense,
			Category:    "餐饮",
			AccountID:   account.ID,
			Description: "测试支出1",
			Date:        time.Now(),
		},
	}

	for _, transaction := range transactions {
		err = service.CreateTransaction(transaction)
		if err != nil {
			t.Fatalf("Failed to create test transaction: %v", err)
		}
	}

	// 查询交易
	query := &TransactionQuery{
		AccountID: account.ID,
		Page:      1,
		PageSize:  10,
	}

	result, total, err := service.GetTransactions(query)
	if err != nil {
		t.Errorf("GetTransactions() error = %v", err)
	}

	if total != 2 {
		t.Errorf("Transaction count = %v, want 2", total)
	}

	if len(result) != 2 {
		t.Errorf("Result length = %v, want 2", len(result))
	}
}

func TestTransactionService_UpdateTransaction(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建测试交易
	transaction := &models.Transaction{
		Amount:      500.00,
		Currency:    "CNY",
		Type:        models.TransactionTypeIncome,
		Category:    "工资",
		AccountID:   account.ID,
		Description: "测试收入",
		Date:        time.Now(),
	}

	err = service.CreateTransaction(transaction)
	if err != nil {
		t.Fatalf("Failed to create test transaction: %v", err)
	}

	// 更新交易
	transaction.Amount = 800.00
	transaction.Description = "更新后的收入"

	err = service.UpdateTransaction(transaction)
	if err != nil {
		t.Errorf("UpdateTransaction() error = %v", err)
	}

	// 验证更新
	updated, err := service.GetTransactionByID(transaction.ID)
	if err != nil {
		t.Errorf("GetTransactionByID() error = %v", err)
	}

	if updated.Amount != 800.00 {
		t.Errorf("Updated amount = %v, want 800.00", updated.Amount)
	}

	if updated.Description != "更新后的收入" {
		t.Errorf("Updated description = %v, want '更新后的收入'", updated.Description)
	}

	// 验证账户余额正确更新
	balance, err := accountService.GetAccountBalance(account.ID)
	if err != nil {
		t.Errorf("GetAccountBalance() error = %v", err)
	}

	expected := 1800.00 // 1000 + 800
	if balance != expected {
		t.Errorf("Account balance = %v, want %v", balance, expected)
	}
}

func TestTransactionService_DeleteTransaction(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建测试交易
	transaction := &models.Transaction{
		Amount:      500.00,
		Currency:    "CNY",
		Type:        models.TransactionTypeIncome,
		Category:    "工资",
		AccountID:   account.ID,
		Description: "测试收入",
		Date:        time.Now(),
	}

	err = service.CreateTransaction(transaction)
	if err != nil {
		t.Fatalf("Failed to create test transaction: %v", err)
	}

	// 删除交易
	err = service.DeleteTransaction(transaction.ID)
	if err != nil {
		t.Errorf("DeleteTransaction() error = %v", err)
	}

	// 验证交易已删除
	_, err = service.GetTransactionByID(transaction.ID)
	if err == nil {
		t.Error("GetTransactionByID() should return error for deleted transaction")
	}

	// 验证账户余额恢复
	balance, err := accountService.GetAccountBalance(account.ID)
	if err != nil {
		t.Errorf("GetAccountBalance() error = %v", err)
	}

	expected := 1000.00 // 恢复到原始余额
	if balance != expected {
		t.Errorf("Account balance = %v, want %v", balance, expected)
	}
}

func TestTransactionService_GetTransactionSummary(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewTransactionService(db)
	accountService := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := accountService.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 创建测试交易
	transactions := []*models.Transaction{
		{
			Amount:      500.00,
			Currency:    "CNY",
			Type:        models.TransactionTypeIncome,
			Category:    "工资",
			AccountID:   account.ID,
			Description: "测试收入",
			Date:        time.Now(),
		},
		{
			Amount:      300.00,
			Currency:    "CNY",
			Type:        models.TransactionTypeExpense,
			Category:    "餐饮",
			AccountID:   account.ID,
			Description: "测试支出",
			Date:        time.Now(),
		},
	}

	for _, transaction := range transactions {
		err = service.CreateTransaction(transaction)
		if err != nil {
			t.Fatalf("Failed to create test transaction: %v", err)
		}
	}

	// 获取汇总
	summary, err := service.GetTransactionSummary(nil, nil)
	if err != nil {
		t.Errorf("GetTransactionSummary() error = %v", err)
	}

	if summary.TransactionCount != 2 {
		t.Errorf("Transaction count = %v, want 2", summary.TransactionCount)
	}

	if summary.TotalIncome["CNY"] != 500.00 {
		t.Errorf("Total income = %v, want 500.00", summary.TotalIncome["CNY"])
	}

	if summary.TotalExpense["CNY"] != 300.00 {
		t.Errorf("Total expense = %v, want 300.00", summary.TotalExpense["CNY"])
	}
}
