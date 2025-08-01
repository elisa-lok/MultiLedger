package models

import (
	"errors"
	"time"

	"gorm.io/gorm"
)

// ExchangeRate 汇率模型
type ExchangeRate struct {
	ID           uint      `json:"id" gorm:"primaryKey"`
	FromCurrency string    `json:"from_currency" gorm:"not null;size:3;index"`
	ToCurrency   string    `json:"to_currency" gorm:"not null;size:3;index"`
	Rate         float64   `json:"rate" gorm:"type:decimal(15,8);not null"`
	Date         time.Time `json:"date" gorm:"not null;index"`
	Source       string    `json:"source" gorm:"size:100"` // 汇率来源
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// TableName 指定表名
func (ExchangeRate) TableName() string {
	return "exchange_rates"
}

// BeforeCreate GORM钩子 - 创建前验证
func (er *ExchangeRate) BeforeCreate(tx *gorm.DB) error {
	return er.validate()
}

// BeforeUpdate GORM钩子 - 更新前验证
func (er *ExchangeRate) BeforeUpdate(tx *gorm.DB) error {
	return er.validate()
}

// validate 验证汇率数据
func (er *ExchangeRate) validate() error {
	if er.FromCurrency == "" || len(er.FromCurrency) != 3 {
		return errors.New("源货币代码必须是3位字符")
	}
	if er.ToCurrency == "" || len(er.ToCurrency) != 3 {
		return errors.New("目标货币代码必须是3位字符")
	}
	if er.Rate <= 0 {
		return errors.New("汇率必须大于0")
	}
	if er.Date.IsZero() {
		return errors.New("汇率日期不能为空")
	}
	return nil
}

// ExchangeRateResponse 汇率响应
type ExchangeRateResponse struct {
	FromCurrency string    `json:"from_currency"`
	ToCurrency   string    `json:"to_currency"`
	Rate         float64   `json:"rate"`
	Date         time.Time `json:"date"`
	Source       string    `json:"source"`
}

// ToResponse 转换为响应格式
func (er *ExchangeRate) ToResponse() *ExchangeRateResponse {
	return &ExchangeRateResponse{
		FromCurrency: er.FromCurrency,
		ToCurrency:   er.ToCurrency,
		Rate:         er.Rate,
		Date:         er.Date,
		Source:       er.Source,
	}
}

// ExchangeRateRequest 汇率请求
type ExchangeRateRequest struct {
	Base   string   `json:"base" validate:"required,len=3"`
	Target []string `json:"target,omitempty"`
}

// ExchangeRatesResponse 批量汇率响应
type ExchangeRatesResponse struct {
	Base  string             `json:"base"`
	Date  time.Time          `json:"date"`
	Rates map[string]float64 `json:"rates"`
}
