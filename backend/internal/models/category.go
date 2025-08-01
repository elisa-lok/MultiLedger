package models

import (
	"errors"
	"regexp"
	"strings"
	"time"

	"gorm.io/gorm"
)

// CategoryType 分类类型枚举
type CategoryType string

const (
	CategoryTypeIncome  CategoryType = "income"  // 收入分类
	CategoryTypeExpense CategoryType = "expense" // 支出分类
)

// Category 分类模型
type Category struct {
	ID          string       `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	Name        string       `json:"name" gorm:"not null;size:255;uniqueIndex:idx_category_name_type" validate:"required,min=1,max=255"`
	Type        CategoryType `json:"type" gorm:"not null;size:50;index:idx_categories_type;uniqueIndex:idx_category_name_type" validate:"required,oneof=income expense"`
	Color       string       `json:"color" gorm:"size:7" validate:"omitempty,len=7,hexcolor"`
	Icon        string       `json:"icon" gorm:"size:50" validate:"omitempty,max=50"`
	Description string       `json:"description" gorm:"size:500" validate:"max=500"`
	IsActive    bool         `json:"is_active" gorm:"default:true"`
	SortOrder   int          `json:"sort_order" gorm:"default:0"`
	CreatedAt   time.Time    `json:"created_at"`
	UpdatedAt   time.Time    `json:"updated_at"`
}

// TableName 指定表名
func (Category) TableName() string {
	return "categories"
}

// BeforeCreate GORM钩子 - 创建前验证
func (c *Category) BeforeCreate(tx *gorm.DB) error {
	return c.validate(tx)
}

// BeforeUpdate GORM钩子 - 更新前验证
func (c *Category) BeforeUpdate(tx *gorm.DB) error {
	return c.validate(tx)
}

// validate 验证分类数据
func (c *Category) validate(tx *gorm.DB) error {
	// 基本验证
	if err := c.validateBasic(); err != nil {
		return err
	}

	// 验证名称唯一性（同类型下）
	if err := c.validateNameUniqueness(tx); err != nil {
		return err
	}

	return nil
}

// validateBasic 基本验证（不依赖数据库）
func (c *Category) validateBasic() error {
	// 验证名称
	c.Name = strings.TrimSpace(c.Name)
	if c.Name == "" {
		return errors.New("分类名称不能为空")
	}
	if len(c.Name) > 255 {
		return errors.New("分类名称不能超过255个字符")
	}

	// 验证类型
	validTypes := []CategoryType{CategoryTypeIncome, CategoryTypeExpense}
	isValidType := false
	for _, validType := range validTypes {
		if c.Type == validType {
			isValidType = true
			break
		}
	}
	if !isValidType {
		return errors.New("无效的分类类型")
	}

	// 验证颜色格式
	if c.Color != "" {
		if !isValidHexColor(c.Color) {
			return errors.New("颜色必须是有效的十六进制格式（如#FF0000）")
		}
	}

	return nil
}

// validateNameUniqueness 验证名称在同类型下的唯一性
func (c *Category) validateNameUniqueness(tx *gorm.DB) error {
	var count int64
	query := tx.Model(&Category{}).Where("name = ? AND type = ?", c.Name, c.Type)

	// 如果是更新操作，排除当前记录
	if c.ID != "" {
		query = query.Where("id != ?", c.ID)
	}

	if err := query.Count(&count).Error; err != nil {
		return err
	}

	if count > 0 {
		return errors.New("该类型下已存在同名分类")
	}

	return nil
}

// isValidHexColor 验证十六进制颜色格式
func isValidHexColor(color string) bool {
	matched, _ := regexp.MatchString(`^#[0-9A-Fa-f]{6}$`, color)
	return matched
}

// CanDelete 检查是否可以删除
func (c *Category) CanDelete(tx *gorm.DB) error {
	var count int64
	if err := tx.Model(&Transaction{}).Where("category = ?", c.Name).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return errors.New("分类存在关联交易，无法删除")
	}
	return nil
}

// GetDisplayName 获取显示名称
func (c *Category) GetDisplayName() string {
	if c.Icon != "" {
		return c.Icon + " " + c.Name
	}
	return c.Name
}

// CategoryCreateRequest 创建分类请求
type CategoryCreateRequest struct {
	Name        string       `json:"name" validate:"required,min=1,max=255"`
	Type        CategoryType `json:"type" validate:"required,oneof=income expense"`
	Color       string       `json:"color" validate:"omitempty,len=7,hexcolor"`
	Icon        string       `json:"icon" validate:"omitempty,max=50"`
	Description string       `json:"description" validate:"max=500"`
	SortOrder   int          `json:"sort_order"`
}

// CategoryUpdateRequest 更新分类请求
type CategoryUpdateRequest struct {
	Name        *string `json:"name,omitempty" validate:"omitempty,min=1,max=255"`
	Color       *string `json:"color,omitempty" validate:"omitempty,len=7,hexcolor"`
	Icon        *string `json:"icon,omitempty" validate:"omitempty,max=50"`
	Description *string `json:"description,omitempty" validate:"omitempty,max=500"`
	IsActive    *bool   `json:"is_active,omitempty"`
	SortOrder   *int    `json:"sort_order,omitempty"`
}

// CategoryResponse 分类响应
type CategoryResponse struct {
	ID          string       `json:"id"`
	Name        string       `json:"name"`
	Type        CategoryType `json:"type"`
	Color       string       `json:"color"`
	Icon        string       `json:"icon"`
	Description string       `json:"description"`
	IsActive    bool         `json:"is_active"`
	SortOrder   int          `json:"sort_order"`
	CreatedAt   time.Time    `json:"created_at"`
	UpdatedAt   time.Time    `json:"updated_at"`
}

// ToResponse 转换为响应格式
func (c *Category) ToResponse() *CategoryResponse {
	return &CategoryResponse{
		ID:          c.ID,
		Name:        c.Name,
		Type:        c.Type,
		Color:       c.Color,
		Icon:        c.Icon,
		Description: c.Description,
		IsActive:    c.IsActive,
		SortOrder:   c.SortOrder,
		CreatedAt:   c.CreatedAt,
		UpdatedAt:   c.UpdatedAt,
	}
}
