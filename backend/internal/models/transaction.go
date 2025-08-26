package models

import (
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"
)

// TransactionType 交易类型枚举
type TransactionType string

const (
	TransactionTypeIncome   TransactionType = "income"   // 收入
	TransactionTypeExpense  TransactionType = "expense"  // 支出
	TransactionTypeTransfer TransactionType = "transfer" // 转账
	TransactionTypeRefund   TransactionType = "refund"   // 退款
)

// Transaction 交易模型
type Transaction struct {
	ID           string          `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	Amount       float64         `json:"amount" gorm:"type:decimal(15,2);not null" validate:"required,gt=0"`
	Currency     string          `json:"currency" gorm:"not null;size:3" validate:"required,len=3,uppercase"`
	Type         TransactionType `json:"type" gorm:"not null;size:50" validate:"required,oneof=income expense transfer refund"`
	Category     string          `json:"category" gorm:"not null;size:255" validate:"required,min=1,max=255"`
	AccountID    string          `json:"account_id" gorm:"not null;type:uuid" validate:"required"`
	ToAccountID  *string         `json:"to_account_id,omitempty" gorm:"type:uuid"`
	Description  string          `json:"description" gorm:"size:1000" validate:"max=1000"`
	Date         time.Time       `json:"date" gorm:"not null" validate:"required"`
	ExchangeRate *float64        `json:"exchange_rate,omitempty" gorm:"type:decimal(10,6)" validate:"omitempty,gt=0"`
	Tags         string          `json:"tags" gorm:"size:500"` // 标签，用逗号分隔
	MemberID     *string         `json:"member_id,omitempty" gorm:"type:uuid;index" validate:"omitempty"`
	UserID       *uint           `json:"user_id,omitempty" gorm:"index" validate:"omitempty"`
	CreatedAt    time.Time       `json:"created_at"`
	UpdatedAt    time.Time       `json:"updated_at"`

	// 关联关系
	User      *User    `json:"user,omitempty" gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE"`
	Member    *Member  `json:"member,omitempty" gorm:"foreignKey:MemberID;constraint:OnDelete:SET NULL"`
	Account   Account  `json:"account,omitempty" gorm:"foreignKey:AccountID;constraint:OnDelete:RESTRICT"`
	ToAccount *Account `json:"to_account,omitempty" gorm:"foreignKey:ToAccountID;constraint:OnDelete:RESTRICT"`
}

// TableName 指定表名
func (Transaction) TableName() string {
	return "transactions"
}

// BeforeCreate GORM钩子 - 创建前验证
func (t *Transaction) BeforeCreate(tx *gorm.DB) error {
	return t.validate(tx)
}

// BeforeUpdate GORM钩子 - 更新前验证
func (t *Transaction) BeforeUpdate(tx *gorm.DB) error {
	return t.validate(tx)
}

// validate 验证交易数据
func (t *Transaction) validate(tx *gorm.DB) error {
	// 验证金额
	if t.Amount <= 0 {
		return errors.New("交易金额必须大于0")
	}

	// 验证货币代码
	t.Currency = strings.ToUpper(strings.TrimSpace(t.Currency))
	if len(t.Currency) != 3 {
		return errors.New("货币代码必须是3位字符")
	}

	// 验证交易类型
	validTypes := []TransactionType{
		TransactionTypeIncome, TransactionTypeExpense, TransactionTypeTransfer, TransactionTypeRefund,
	}
	isValidType := false
	for _, validType := range validTypes {
		if t.Type == validType {
			isValidType = true
			break
		}
	}
	if !isValidType {
		return errors.New("无效的交易类型")
	}

	// 验证分类
	t.Category = strings.TrimSpace(t.Category)
	if t.Category == "" {
		return errors.New("交易分类不能为空")
	}

	// 验证账户ID
	if t.AccountID == "" {
		return errors.New("账户ID不能为空")
	}

	// 验证转账逻辑
	if t.Type == TransactionTypeTransfer {
		if t.ToAccountID == nil || *t.ToAccountID == "" {
			return errors.New("转账交易必须指定目标账户")
		}
		if t.AccountID == *t.ToAccountID {
			return errors.New("转账的源账户和目标账户不能相同")
		}
	} else {
		if t.ToAccountID != nil {
			return errors.New("非转账交易不能指定目标账户")
		}
	}

	// 验证账户是否存在
	if err := t.validateAccountExists(tx); err != nil {
		return err
	}

	// 验证日期
	if t.Date.IsZero() {
		return errors.New("交易日期不能为空")
	}

	// 验证汇率
	if t.ExchangeRate != nil && *t.ExchangeRate <= 0 {
		return errors.New("汇率必须大于0")
	}

	return nil
}

// validateAccountExists 验证账户是否存在
func (t *Transaction) validateAccountExists(tx *gorm.DB) error {
	var account Account
	if err := tx.First(&account, "id = ?", t.AccountID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("源账户不存在")
		}
		return err
	}

	if t.ToAccountID != nil {
		var toAccount Account
		if err := tx.First(&toAccount, "id = ?", *t.ToAccountID).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return errors.New("目标账户不存在")
			}
			return err
		}
	}

	return nil
}

// GetDisplayAmount 获取显示金额（考虑交易类型）
func (t *Transaction) GetDisplayAmount() float64 {
	if t.Type == TransactionTypeExpense {
		return -t.Amount
	}
	return t.Amount
}

// GetTagList 获取标签列表
func (t *Transaction) GetTagList() []string {
	if t.Tags == "" {
		return []string{}
	}
	tags := strings.Split(t.Tags, ",")
	result := make([]string, 0, len(tags))
	for _, tag := range tags {
		tag = strings.TrimSpace(tag)
		if tag != "" {
			result = append(result, tag)
		}
	}
	return result
}

// SetTags 设置标签
func (t *Transaction) SetTags(tags []string) {
	cleanTags := make([]string, 0, len(tags))
	for _, tag := range tags {
		tag = strings.TrimSpace(tag)
		if tag != "" {
			cleanTags = append(cleanTags, tag)
		}
	}
	t.Tags = strings.Join(cleanTags, ",")
}

// TransactionCreateRequest 创建交易请求
type TransactionCreateRequest struct {
	Amount       float64         `json:"amount" validate:"required,gt=0"`
	Currency     string          `json:"currency" validate:"required,len=3"`
	Type         TransactionType `json:"type" validate:"required,oneof=income expense transfer refund"`
	Category     string          `json:"category" validate:"required,min=1,max=255"`
	AccountID    string          `json:"account_id" validate:"required"`
	ToAccountID  *string         `json:"to_account_id,omitempty"`
	Description  string          `json:"description" validate:"max=1000"`
	Date         time.Time       `json:"date" validate:"required"`
	ExchangeRate *float64        `json:"exchange_rate,omitempty" validate:"omitempty,gt=0"`
	Tags         []string        `json:"tags,omitempty"`
	MemberID     *string         `json:"member_id,omitempty"`
}

// TransactionUpdateRequest 更新交易请求
type TransactionUpdateRequest struct {
	Amount       *float64         `json:"amount,omitempty" validate:"omitempty,gt=0"`
	Currency     *string          `json:"currency,omitempty" validate:"omitempty,len=3"`
	Type         *TransactionType `json:"type,omitempty" validate:"omitempty,oneof=income expense transfer refund"`
	Category     *string          `json:"category,omitempty" validate:"omitempty,min=1,max=255"`
	AccountID    *string          `json:"account_id,omitempty"`
	ToAccountID  *string          `json:"to_account_id,omitempty"`
	Description  *string          `json:"description,omitempty" validate:"omitempty,max=1000"`
	Date         *time.Time       `json:"date,omitempty"`
	ExchangeRate *float64         `json:"exchange_rate,omitempty" validate:"omitempty,gt=0"`
	Tags         []string         `json:"tags,omitempty"`
	MemberID     *string          `json:"member_id,omitempty"`
}

// TransactionSearchRequest 搜索交易请求
type TransactionSearchRequest struct {
	Type        *TransactionType `json:"type,omitempty"`
	Category    *string          `json:"category,omitempty"`
	AccountID   *string          `json:"account_id,omitempty"`
	MemberID    *string          `json:"member_id,omitempty"`
	StartDate   *time.Time       `json:"start_date,omitempty"`
	EndDate     *time.Time       `json:"end_date,omitempty"`
	MinAmount   *float64         `json:"min_amount,omitempty"`
	MaxAmount   *float64         `json:"max_amount,omitempty"`
	Currency    *string          `json:"currency,omitempty"`
	Description *string          `json:"description,omitempty"`
	Tags        []string         `json:"tags,omitempty"`
	Page        int              `json:"page" validate:"min=1"`
	PageSize    int              `json:"page_size" validate:"min=1,max=100"`
	SortBy      string           `json:"sort_by" validate:"omitempty,oneof=date amount created_at"`
	SortOrder   string           `json:"sort_order" validate:"omitempty,oneof=asc desc"`
}

// TransactionResponse 交易响应
type TransactionResponse struct {
	ID           string          `json:"id"`
	Amount       float64         `json:"amount"`
	Currency     string          `json:"currency"`
	Type         TransactionType `json:"type"`
	Category     string          `json:"category"`
	AccountID    string          `json:"account_id"`
	ToAccountID  *string         `json:"to_account_id,omitempty"`
	Description  string          `json:"description"`
	Date         time.Time       `json:"date"`
	ExchangeRate *float64        `json:"exchange_rate,omitempty"`
	Tags         []string        `json:"tags"`
	MemberID     *string         `json:"member_id,omitempty"`
	CreatedAt    time.Time       `json:"created_at"`
	UpdatedAt    time.Time       `json:"updated_at"`

	// 关联数据
	Account   *Account `json:"account,omitempty"`
	ToAccount *Account `json:"to_account,omitempty"`
	Member    *Member  `json:"member,omitempty"`
}

// ToResponse 转换为响应格式
func (t *Transaction) ToResponse() *TransactionResponse {
	return &TransactionResponse{
		ID:           t.ID,
		Amount:       t.Amount,
		Currency:     t.Currency,
		Type:         t.Type,
		Category:     t.Category,
		AccountID:    t.AccountID,
		ToAccountID:  t.ToAccountID,
		Description:  t.Description,
		Date:         t.Date,
		ExchangeRate: t.ExchangeRate,
		Tags:         t.GetTagList(),
		MemberID:     t.MemberID,
		CreatedAt:    t.CreatedAt,
		UpdatedAt:    t.UpdatedAt,
		Account:      &t.Account,
		ToAccount:    t.ToAccount,
		Member:       t.Member,
	}
}

// TransferRequest 转账请求
type TransferRequest struct {
	FromAccountID string    `json:"from_account_id" validate:"required"`
	ToAccountID   string    `json:"to_account_id" validate:"required"`
	Amount        float64   `json:"amount" validate:"required,gt=0"`
	Description   string    `json:"description" validate:"max=500"`
	Currency      string    `json:"currency,omitempty" validate:"omitempty,len=3"`
	Date          time.Time `json:"date,omitempty"`
	MemberID      *string   `json:"member_id,omitempty"`
	ExchangeRate  *float64  `json:"exchange_rate,omitempty" validate:"omitempty,gt=0"`
}

// RefundRequest 退款请求
type RefundRequest struct {
	OriginalTransactionID string    `json:"original_transaction_id" validate:"required"`
	Amount                *float64  `json:"amount,omitempty" validate:"omitempty,gt=0"`
	Description           string    `json:"description" validate:"max=1000"`
	Date                  time.Time `json:"date" validate:"required"`
	MemberID              *string   `json:"member_id,omitempty"`
}
