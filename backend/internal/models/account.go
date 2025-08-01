package models

import (
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"
)

// AccountType 账户类型枚举
type AccountType string

const (
	AccountTypeChecking   AccountType = "checking"   // 支票账户
	AccountTypeSavings    AccountType = "savings"    // 储蓄账户
	AccountTypeCredit     AccountType = "credit"     // 信用账户
	AccountTypeCash       AccountType = "cash"       // 现金账户
	AccountTypeInvestment AccountType = "investment" // 投资账户
)

// Account 账户模型
type Account struct {
	ID          string      `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	Name        string      `json:"name" gorm:"not null;size:255" validate:"required,min=1,max=255"`
	Type        AccountType `json:"type" gorm:"not null;size:50" validate:"required,oneof=checking savings credit cash investment"`
	Currency    string      `json:"currency" gorm:"not null;size:3" validate:"required,len=3,uppercase"`
	Balance     float64     `json:"balance" gorm:"type:decimal(15,2);default:0" validate:"gte=0"`
	Description string      `json:"description" gorm:"size:500" validate:"max=500"`
	IsActive    bool        `json:"is_active" gorm:"default:true"`
	UserID      *uint       `json:"user_id,omitempty" gorm:"index" validate:"omitempty"`
	CreatedAt   time.Time   `json:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at"`

	// 关联关系
	User           *User         `json:"user,omitempty" gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE"`
	Transactions   []Transaction `json:"transactions,omitempty" gorm:"foreignKey:AccountID"`
	ToTransactions []Transaction `json:"to_transactions,omitempty" gorm:"foreignKey:ToAccountID"`
}

// TableName 指定表名
func (Account) TableName() string {
	return "accounts"
}

// BeforeCreate GORM钩子 - 创建前验证
func (a *Account) BeforeCreate(tx *gorm.DB) error {
	return a.validate()
}

// BeforeUpdate GORM钩子 - 更新前验证
func (a *Account) BeforeUpdate(tx *gorm.DB) error {
	return a.validate()
}

// validate 验证账户数据
func (a *Account) validate() error {
	// 验证账户名称
	a.Name = strings.TrimSpace(a.Name)
	if a.Name == "" {
		return errors.New("账户名称不能为空")
	}
	if len(a.Name) > 255 {
		return errors.New("账户名称不能超过255个字符")
	}

	// 验证账户类型
	validTypes := []AccountType{
		AccountTypeChecking, AccountTypeSavings, AccountTypeCredit,
		AccountTypeCash, AccountTypeInvestment,
	}
	isValidType := false
	for _, validType := range validTypes {
		if a.Type == validType {
			isValidType = true
			break
		}
	}
	if !isValidType {
		return errors.New("无效的账户类型")
	}

	// 验证货币代码
	a.Currency = strings.ToUpper(strings.TrimSpace(a.Currency))
	if len(a.Currency) != 3 {
		return errors.New("货币代码必须是3位字符")
	}

	// 验证余额
	if a.Balance < 0 && a.Type != AccountTypeCredit {
		return errors.New("非信用账户余额不能为负数")
	}

	return nil
}

// GetDisplayName 获取显示名称
func (a *Account) GetDisplayName() string {
	return a.Name + " (" + string(a.Type) + ")"
}

// CanDelete 检查是否可以删除
func (a *Account) CanDelete(tx *gorm.DB) error {
	var count int64
	if err := tx.Model(&Transaction{}).Where("account_id = ? OR to_account_id = ?", a.ID, a.ID).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return errors.New("账户存在关联交易，无法删除")
	}
	return nil
}

// ToResponse 转换为响应格式
func (a *Account) ToResponse() *AccountResponse {
	return &AccountResponse{
		ID:          a.ID,
		Name:        a.Name,
		Type:        a.Type,
		Currency:    a.Currency,
		Balance:     a.Balance,
		Description: a.Description,
		IsActive:    a.IsActive,
		CreatedAt:   a.CreatedAt,
		UpdatedAt:   a.UpdatedAt,
	}
}

// AccountCreateRequest 创建账户请求
type AccountCreateRequest struct {
	Name        string      `json:"name" validate:"required,min=1,max=255"`
	Type        AccountType `json:"type" validate:"required,oneof=checking savings credit cash investment"`
	Currency    string      `json:"currency" validate:"required,len=3"`
	Balance     float64     `json:"balance" validate:"gte=0"`
	Description string      `json:"description" validate:"max=500"`
}

// AccountUpdateRequest 更新账户请求
type AccountUpdateRequest struct {
	Name        *string      `json:"name,omitempty" validate:"omitempty,min=1,max=255"`
	Type        *AccountType `json:"type,omitempty" validate:"omitempty,oneof=checking savings credit cash investment"`
	Currency    *string      `json:"currency,omitempty" validate:"omitempty,len=3"`
	Balance     *float64     `json:"balance,omitempty" validate:"omitempty,gte=0"`
	Description *string      `json:"description,omitempty" validate:"omitempty,max=500"`
	IsActive    *bool        `json:"is_active,omitempty"`
}

// AccountResponse 账户响应
type AccountResponse struct {
	ID          string      `json:"id"`
	Name        string      `json:"name"`
	Type        AccountType `json:"type"`
	Currency    string      `json:"currency"`
	Balance     float64     `json:"balance"`
	Description string      `json:"description"`
	IsActive    bool        `json:"is_active"`
	CreatedAt   time.Time   `json:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at"`
}

// AccountSummary 账户汇总
type AccountSummary struct {
	TotalAccounts      int64              `json:"total_accounts"`
	BalancesByCurrency map[string]float64 `json:"balances_by_currency"`
	AccountsByType     map[string]int64   `json:"accounts_by_type"`
}
