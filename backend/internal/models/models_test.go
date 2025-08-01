package models

import (
	"testing"
	"time"
)

func TestAccount_Validate(t *testing.T) {
	tests := []struct {
		name    string
		account Account
		wantErr bool
	}{
		{
			name: "valid account",
			account: Account{
				Name:     "测试账户",
				Type:     AccountTypeChecking,
				Currency: "CNY",
				Balance:  1000.00,
			},
			wantErr: false,
		},
		{
			name: "empty name",
			account: Account{
				Name:     "",
				Type:     AccountTypeChecking,
				Currency: "CNY",
				Balance:  1000.00,
			},
			wantErr: true,
		},
		{
			name: "invalid type",
			account: Account{
				Name:     "测试账户",
				Type:     AccountType("invalid"),
				Currency: "CNY",
				Balance:  1000.00,
			},
			wantErr: true,
		},
		{
			name: "invalid currency",
			account: Account{
				Name:     "测试账户",
				Type:     AccountTypeChecking,
				Currency: "INVALID",
				Balance:  1000.00,
			},
			wantErr: true,
		},
		{
			name: "negative balance for non-credit account",
			account: Account{
				Name:     "测试账户",
				Type:     AccountTypeChecking,
				Currency: "CNY",
				Balance:  -100.00,
			},
			wantErr: true,
		},
		{
			name: "negative balance for credit account",
			account: Account{
				Name:     "信用卡",
				Type:     AccountTypeCredit,
				Currency: "CNY",
				Balance:  -100.00,
			},
			wantErr: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := tt.account.validate()
			if (err != nil) != tt.wantErr {
				t.Errorf("Account.validate() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}

func TestAccount_GetDisplayName(t *testing.T) {
	account := Account{
		Name: "测试账户",
		Type: AccountTypeChecking,
	}

	expected := "测试账户 (checking)"
	if got := account.GetDisplayName(); got != expected {
		t.Errorf("Account.GetDisplayName() = %v, want %v", got, expected)
	}
}

func TestTransaction_GetDisplayAmount(t *testing.T) {
	tests := []struct {
		name        string
		transaction Transaction
		expected    float64
	}{
		{
			name: "income transaction",
			transaction: Transaction{
				Amount: 100.00,
				Type:   TransactionTypeIncome,
			},
			expected: 100.00,
		},
		{
			name: "expense transaction",
			transaction: Transaction{
				Amount: 100.00,
				Type:   TransactionTypeExpense,
			},
			expected: -100.00,
		},
		{
			name: "transfer transaction",
			transaction: Transaction{
				Amount: 100.00,
				Type:   TransactionTypeTransfer,
			},
			expected: 100.00,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := tt.transaction.GetDisplayAmount(); got != tt.expected {
				t.Errorf("Transaction.GetDisplayAmount() = %v, want %v", got, tt.expected)
			}
		})
	}
}

func TestTransaction_TagOperations(t *testing.T) {
	transaction := Transaction{}

	// 测试设置标签
	tags := []string{"食物", "外卖", "午餐"}
	transaction.SetTags(tags)

	if transaction.Tags != "食物,外卖,午餐" {
		t.Errorf("SetTags() failed, got %v", transaction.Tags)
	}

	// 测试获取标签列表
	gotTags := transaction.GetTagList()
	if len(gotTags) != 3 {
		t.Errorf("GetTagList() length = %v, want 3", len(gotTags))
	}

	// 测试空标签
	transaction.SetTags([]string{})
	if len(transaction.GetTagList()) != 0 {
		t.Error("Empty tags should return empty list")
	}
}

func TestCategory_GetDisplayName(t *testing.T) {
	tests := []struct {
		name     string
		category Category
		expected string
	}{
		{
			name: "with icon",
			category: Category{
				Name: "餐饮",
				Icon: "🍽️",
			},
			expected: "🍽️ 餐饮",
		},
		{
			name: "without icon",
			category: Category{
				Name: "餐饮",
			},
			expected: "餐饮",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := tt.category.GetDisplayName(); got != tt.expected {
				t.Errorf("Category.GetDisplayName() = %v, want %v", got, tt.expected)
			}
		})
	}
}

func TestValidHexColor(t *testing.T) {
	tests := []struct {
		color    string
		expected bool
	}{
		{"#FF0000", true},
		{"#00ff00", true},
		{"#123ABC", true},
		{"FF0000", false},
		{"#FF00", false},
		{"#GG0000", false},
		{"", false},
	}

	for _, tt := range tests {
		t.Run(tt.color, func(t *testing.T) {
			if got := isValidHexColor(tt.color); got != tt.expected {
				t.Errorf("isValidHexColor(%v) = %v, want %v", tt.color, got, tt.expected)
			}
		})
	}
}

func TestExchangeRate_Validate(t *testing.T) {
	tests := []struct {
		name         string
		exchangeRate ExchangeRate
		wantErr      bool
	}{
		{
			name: "valid exchange rate",
			exchangeRate: ExchangeRate{
				BaseCurrency:   "USD",
				TargetCurrency: "CNY",
				Rate:           6.8,
				Date:           time.Now(),
				Source:         ExchangeRateSourceAPI,
			},
			wantErr: false,
		},
		{
			name: "same currencies",
			exchangeRate: ExchangeRate{
				BaseCurrency:   "USD",
				TargetCurrency: "USD",
				Rate:           1.0,
				Date:           time.Now(),
				Source:         ExchangeRateSourceAPI,
			},
			wantErr: true,
		},
		{
			name: "zero rate",
			exchangeRate: ExchangeRate{
				BaseCurrency:   "USD",
				TargetCurrency: "CNY",
				Rate:           0,
				Date:           time.Now(),
				Source:         ExchangeRateSourceAPI,
			},
			wantErr: true,
		},
		{
			name: "invalid source",
			exchangeRate: ExchangeRate{
				BaseCurrency:   "USD",
				TargetCurrency: "CNY",
				Rate:           6.8,
				Date:           time.Now(),
				Source:         ExchangeRateSource("invalid"),
			},
			wantErr: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := tt.exchangeRate.validate()
			if (err != nil) != tt.wantErr {
				t.Errorf("ExchangeRate.validate() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}

func TestExchangeRate_GetCurrencyPair(t *testing.T) {
	rate := ExchangeRate{
		BaseCurrency:   "USD",
		TargetCurrency: "CNY",
	}

	expected := "USD/CNY"
	if got := rate.GetCurrencyPair(); got != expected {
		t.Errorf("ExchangeRate.GetCurrencyPair() = %v, want %v", got, expected)
	}
}

func TestExchangeRate_GetInverseRate(t *testing.T) {
	rate := ExchangeRate{
		Rate: 6.8,
	}

	expected := 1.0 / 6.8
	if got := rate.GetInverseRate(); got != expected {
		t.Errorf("ExchangeRate.GetInverseRate() = %v, want %v", got, expected)
	}
}

func TestUserSetting_BoolValue(t *testing.T) {
	setting := UserSetting{
		Key:      "test_bool",
		Value:    "true",
		DataType: "boolean",
	}

	value, err := setting.GetBoolValue()
	if err != nil {
		t.Errorf("GetBoolValue() error = %v", err)
	}
	if !value {
		t.Error("GetBoolValue() should return true")
	}

	// 测试设置布尔值
	setting.SetBoolValue(false)
	if setting.Value != "false" {
		t.Errorf("SetBoolValue(false) should set Value to 'false', got %v", setting.Value)
	}
	if setting.DataType != "boolean" {
		t.Errorf("SetBoolValue() should set DataType to 'boolean', got %v", setting.DataType)
	}
}
