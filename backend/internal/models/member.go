package models

import (
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"
)

// Member 成员模型
type Member struct {
	ID          string    `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	Name        string    `json:"name" gorm:"not null;size:255" validate:"required,min=1,max=255"`
	Avatar      string    `json:"avatar" gorm:"size:500" validate:"omitempty,max=500"`
	Email       string    `json:"email" gorm:"size:255" validate:"omitempty,email,max=255"`
	Phone       string    `json:"phone" gorm:"size:50" validate:"omitempty,max=50"`
	Description string    `json:"description" gorm:"size:500" validate:"max=500"`
	IsActive    bool      `json:"is_active"`
	UserID      *uint     `json:"user_id,omitempty" gorm:"index" validate:"omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	// 关联关系
	User         *User         `json:"user,omitempty" gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE"`
	Transactions []Transaction `json:"transactions,omitempty" gorm:"foreignKey:MemberID"`
}

// TableName 指定表名
func (Member) TableName() string {
	return "members"
}

// BeforeCreate GORM钩子 - 创建前验证
func (m *Member) BeforeCreate(tx *gorm.DB) error {
	return m.validate(tx)
}

// BeforeUpdate GORM钩子 - 更新前验证
func (m *Member) BeforeUpdate(tx *gorm.DB) error {
	return m.validate(tx)
}

// validate 验证成员数据
func (m *Member) validate(tx *gorm.DB) error {
	// 验证成员名称
	m.Name = strings.TrimSpace(m.Name)
	if m.Name == "" {
		return errors.New("成员名称不能为空")
	}
	if len(m.Name) > 255 {
		return errors.New("成员名称不能超过255个字符")
	}

	// 验证名称唯一性（同用户下）
	if err := m.validateNameUniqueness(tx); err != nil {
		return err
	}

	// 清理描述字段
	if m.Description != "" {
		m.Description = strings.TrimSpace(m.Description)
	}

	return nil
}

// validateNameUniqueness 验证名称在同用户下的唯一性
func (m *Member) validateNameUniqueness(tx *gorm.DB) error {
	var count int64
	query := tx.Model(&Member{}).Where("name = ?", m.Name)

	// 如果有用户ID，限制在同用户下
	if m.UserID != nil {
		query = query.Where("user_id = ?", *m.UserID)
	} else {
		query = query.Where("user_id IS NULL")
	}

	// 如果是更新操作，排除当前记录
	if m.ID != "" {
		query = query.Where("id != ?", m.ID)
	}

	if err := query.Count(&count).Error; err != nil {
		return err
	}

	if count > 0 {
		return errors.New("已存在同名成员")
	}

	return nil
}

// CanDelete 检查是否可以删除
func (m *Member) CanDelete(tx *gorm.DB) error {
	var count int64
	if err := tx.Model(&Transaction{}).Where("member_id = ?", m.ID).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return errors.New("成员存在关联交易，无法删除")
	}
	return nil
}

// GetDisplayName 获取显示名称
func (m *Member) GetDisplayName() string {
	return m.Name
}

// MemberCreateRequest 创建成员请求
type MemberCreateRequest struct {
	Name        string `json:"name" validate:"required,min=1,max=255"`
	Avatar      string `json:"avatar" validate:"omitempty,max=500"`
	Description string `json:"description" validate:"max=500"`
	IsActive    bool   `json:"is_active"`
}

// MemberUpdateRequest 更新成员请求
type MemberUpdateRequest struct {
	Name        *string `json:"name,omitempty" validate:"omitempty,min=1,max=255"`
	Avatar      *string `json:"avatar,omitempty" validate:"omitempty,max=500"`
	Description *string `json:"description,omitempty" validate:"omitempty,max=500"`
	IsActive    *bool   `json:"is_active,omitempty"`
}

// MemberResponse 成员响应
type MemberResponse struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Avatar      string    `json:"avatar"`
	Description string    `json:"description"`
	IsActive    bool      `json:"is_active"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// ToResponse 转换为响应格式
func (m *Member) ToResponse() *MemberResponse {
	return &MemberResponse{
		ID:          m.ID,
		Name:        m.Name,
		Avatar:      m.Avatar,
		Description: m.Description,
		IsActive:    m.IsActive,
		CreatedAt:   m.CreatedAt,
		UpdatedAt:   m.UpdatedAt,
	}
}
