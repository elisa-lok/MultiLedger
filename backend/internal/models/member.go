package models

import (
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"
)

// Member member model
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

	// Associations
	User         *User         `json:"user,omitempty" gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE"`
	Transactions []Transaction `json:"transactions,omitempty" gorm:"foreignKey:MemberID"`
}

// TableName specify table name
func (Member) TableName() string {
	return "members"
}

// BeforeCreate GORM hook - validate before creation
func (m *Member) BeforeCreate(tx *gorm.DB) error {
	return m.validate(tx)
}

// BeforeUpdate GORM hook - validate before update
func (m *Member) BeforeUpdate(tx *gorm.DB) error {
	return m.validate(tx)
}

// validate validate member data
func (m *Member) validate(tx *gorm.DB) error {
	// Validate member name
	m.Name = strings.TrimSpace(m.Name)
	if m.Name == "" {
		return errors.New("member name cannot be empty")
	}
	if len(m.Name) > 255 {
		return errors.New("member name cannot exceed 255 characters")
	}

	// Validate name uniqueness (within same user)
	if err := m.validateNameUniqueness(tx); err != nil {
		return err
	}

	// Clean description field
	if m.Description != "" {
		m.Description = strings.TrimSpace(m.Description)
	}

	return nil
}

// validateNameUniqueness validate name uniqueness within same user
func (m *Member) validateNameUniqueness(tx *gorm.DB) error {
	var count int64
	query := tx.Model(&Member{}).Where("name = ?", m.Name)

	// If user ID exists, limit to same user
	if m.UserID != nil {
		query = query.Where("user_id = ?", *m.UserID)
	} else {
		query = query.Where("user_id IS NULL")
	}

	// If update operation, exclude current record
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

// CanDelete check if can be deleted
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

// GetDisplayName get display name
func (m *Member) GetDisplayName() string {
	return m.Name
}

// MemberCreateRequest create member request
type MemberCreateRequest struct {
	Name        string `json:"name" validate:"required,min=1,max=255"`
	Avatar      string `json:"avatar" validate:"omitempty,max=500"`
	Description string `json:"description" validate:"max=500"`
	IsActive    bool   `json:"is_active"`
}

// MemberUpdateRequest update member request
type MemberUpdateRequest struct {
	Name        *string `json:"name,omitempty" validate:"omitempty,min=1,max=255"`
	Avatar      *string `json:"avatar,omitempty" validate:"omitempty,max=500"`
	Description *string `json:"description,omitempty" validate:"omitempty,max=500"`
	IsActive    *bool   `json:"is_active,omitempty"`
}

// MemberResponse member response
type MemberResponse struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Avatar      string    `json:"avatar"`
	Description string    `json:"description"`
	IsActive    bool      `json:"is_active"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// ToResponse convert to response format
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
