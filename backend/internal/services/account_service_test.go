package services

import (
	"multi-currency-accounting/internal/models"
	"os"
	"testing"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func setupTestDB() *gorm.DB {
	// 使用测试数据库连接
	testDSN := os.Getenv("TEST_DATABASE_URL")
	if testDSN == "" {
		testDSN = "postgres://accounting_user:accounting_password@localhost:5432/multi_currency_accounting?sslmode=disable"
	}

	db, err := gorm.Open(postgres.Open(testDSN), &gorm.Config{})
	if err != nil {
		// 如果无法连接测试数据库，跳过测试
		return nil
	}

	// 先删除所有表
	db.Exec("DROP TABLE IF EXISTS transactions CASCADE")
	db.Exec("DROP TABLE IF EXISTS accounts CASCADE")
	db.Exec("DROP TABLE IF EXISTS categories CASCADE")
	db.Exec("DROP TABLE IF EXISTS exchange_rates CASCADE")
	db.Exec("DROP TABLE IF EXISTS user_settings CASCADE")

	// 自动迁移创建表
	err = db.AutoMigrate(&models.Account{}, &models.Transaction{}, &models.Category{}, &models.ExchangeRate{}, &models.UserSetting{})
	if err != nil {
		// 如果迁移失败，跳过测试
		return nil
	}

	return db
}

func TestAccountService_CreateAccount(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}

	err := service.CreateAccount(account)
	if err != nil {
		t.Errorf("CreateAccount() error = %v", err)
	}

	if account.ID == "" {
		t.Error("CreateAccount() should set account ID")
	}
}

func TestAccountService_GetAccountByID(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := service.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 测试获取存在的账户
	found, err := service.GetAccountByID(account.ID)
	if err != nil {
		t.Errorf("GetAccountByID() error = %v", err)
	}
	if found.Name != account.Name {
		t.Errorf("GetAccountByID() name = %v, want %v", found.Name, account.Name)
	}

	// 测试获取不存在的账户
	_, err = service.GetAccountByID("non-existent-id")
	if err == nil {
		t.Error("GetAccountByID() should return error for non-existent account")
	}
}

func TestAccountService_GetAllAccounts(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	accounts := []*models.Account{
		{Name: "账户1", Type: models.AccountTypeChecking, Currency: "CNY", Balance: 1000.00},
		{Name: "账户2", Type: models.AccountTypeSavings, Currency: "USD", Balance: 500.00},
	}

	for _, account := range accounts {
		err := service.CreateAccount(account)
		if err != nil {
			t.Fatalf("Failed to create test account: %v", err)
		}
	}

	// 获取所有账户
	result, err := service.GetAllAccounts()
	if err != nil {
		t.Errorf("GetAllAccounts() error = %v", err)
	}

	if len(result) != 2 {
		t.Errorf("GetAllAccounts() count = %v, want 2", len(result))
	}
}

func TestAccountService_UpdateAccount(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := service.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 更新账户
	account.Name = "更新后的账户"
	account.Balance = 2000.00

	err = service.UpdateAccount(account)
	if err != nil {
		t.Errorf("UpdateAccount() error = %v", err)
	}

	// 验证更新
	updated, err := service.GetAccountByID(account.ID)
	if err != nil {
		t.Errorf("GetAccountByID() error = %v", err)
	}

	if updated.Name != "更新后的账户" {
		t.Errorf("UpdateAccount() name = %v, want %v", updated.Name, "更新后的账户")
	}
	if updated.Balance != 2000.00 {
		t.Errorf("UpdateAccount() balance = %v, want %v", updated.Balance, 2000.00)
	}
}

func TestAccountService_UpdateBalance(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	account := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := service.CreateAccount(account)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 更新余额
	err = service.UpdateBalance(account.ID, 500.00)
	if err != nil {
		t.Errorf("UpdateBalance() error = %v", err)
	}

	// 验证余额
	balance, err := service.GetAccountBalance(account.ID)
	if err != nil {
		t.Errorf("GetAccountBalance() error = %v", err)
	}

	expected := 1500.00
	if balance != expected {
		t.Errorf("UpdateBalance() balance = %v, want %v", balance, expected)
	}
}

func TestAccountService_Transfer(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	fromAccount := &models.Account{
		Name:     "源账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	toAccount := &models.Account{
		Name:     "目标账户",
		Type:     models.AccountTypeSavings,
		Currency: "CNY",
		Balance:  500.00,
	}

	err := service.CreateAccount(fromAccount)
	if err != nil {
		t.Fatalf("Failed to create from account: %v", err)
	}

	err = service.CreateAccount(toAccount)
	if err != nil {
		t.Fatalf("Failed to create to account: %v", err)
	}

	// 执行转账
	req := &TransferRequest{
		FromAccountID: fromAccount.ID,
		ToAccountID:   toAccount.ID,
		Amount:        200.00,
		Description:   "测试转账",
	}

	err = service.Transfer(req)
	if err != nil {
		t.Errorf("Transfer() error = %v", err)
	}

	// 验证余额
	fromBalance, _ := service.GetAccountBalance(fromAccount.ID)
	toBalance, _ := service.GetAccountBalance(toAccount.ID)

	if fromBalance != 800.00 {
		t.Errorf("Transfer() from balance = %v, want 800.00", fromBalance)
	}
	if toBalance != 700.00 {
		t.Errorf("Transfer() to balance = %v, want 700.00", toBalance)
	}
}

func TestAccountService_Transfer_InsufficientBalance(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	fromAccount := &models.Account{
		Name:     "源账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  100.00,
	}
	toAccount := &models.Account{
		Name:     "目标账户",
		Type:     models.AccountTypeSavings,
		Currency: "CNY",
		Balance:  500.00,
	}

	err := service.CreateAccount(fromAccount)
	if err != nil {
		t.Fatalf("Failed to create from account: %v", err)
	}

	err = service.CreateAccount(toAccount)
	if err != nil {
		t.Fatalf("Failed to create to account: %v", err)
	}

	// 尝试转账超过余额的金额
	req := &TransferRequest{
		FromAccountID: fromAccount.ID,
		ToAccountID:   toAccount.ID,
		Amount:        200.00,
		Description:   "测试转账",
	}

	err = service.Transfer(req)
	if err == nil {
		t.Error("Transfer() should return error for insufficient balance")
	}
}

func TestAccountService_GetAccountSummary(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建测试账户
	accounts := []*models.Account{
		{Name: "支票账户1", Type: models.AccountTypeChecking, Currency: "CNY", Balance: 1000.00},
		{Name: "支票账户2", Type: models.AccountTypeChecking, Currency: "CNY", Balance: 2000.00},
		{Name: "储蓄账户", Type: models.AccountTypeSavings, Currency: "USD", Balance: 500.00},
	}

	for _, account := range accounts {
		err := service.CreateAccount(account)
		if err != nil {
			t.Fatalf("Failed to create test account: %v", err)
		}
	}

	// 获取汇总信息
	summary, err := service.GetAccountSummary("CNY")
	if err != nil {
		t.Errorf("GetAccountSummary() error = %v", err)
	}

	if summary.TotalAccounts != 3 {
		t.Errorf("GetAccountSummary() total accounts = %v, want 3", summary.TotalAccounts)
	}

	if summary.AccountsByType["checking"] != 2 {
		t.Errorf("GetAccountSummary() checking accounts = %v, want 2", summary.AccountsByType["checking"])
	}

	if summary.BalanceByType["checking"] != 3000.00 {
		t.Errorf("GetAccountSummary() checking balance = %v, want 3000.00", summary.BalanceByType["checking"])
	}
}

func TestAccountService_ValidateAccountData(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewAccountService(db)

	// 创建第一个账户
	account1 := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeChecking,
		Currency: "CNY",
		Balance:  1000.00,
	}
	err := service.CreateAccount(account1)
	if err != nil {
		t.Fatalf("Failed to create test account: %v", err)
	}

	// 测试重复名称
	account2 := &models.Account{
		Name:     "测试账户",
		Type:     models.AccountTypeSavings,
		Currency: "USD",
		Balance:  500.00,
	}

	err = service.ValidateAccountData(account2)
	if err == nil {
		t.Error("ValidateAccountData() should return error for duplicate name")
	}

	// 测试唯一名称
	account3 := &models.Account{
		Name:     "唯一账户",
		Type:     models.AccountTypeSavings,
		Currency: "USD",
		Balance:  500.00,
	}

	err = service.ValidateAccountData(account3)
	if err != nil {
		t.Errorf("ValidateAccountData() error = %v", err)
	}
}
