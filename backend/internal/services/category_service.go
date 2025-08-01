package services

import (
	"errors"
	"fmt"

	"multi-currency-accounting/internal/models"

	"gorm.io/gorm"
)

// CategoryService 分类服务
type CategoryService struct {
	db *gorm.DB
}

// NewCategoryService 创建分类服务
func NewCategoryService(db *gorm.DB) *CategoryService {
	return &CategoryService{
		db: db,
	}
}

// CreateCategory 创建分类
func (s *CategoryService) CreateCategory(req *models.CategoryCreateRequest) (*models.CategoryResponse, error) {
	category := &models.Category{
		Name:        req.Name,
		Type:        req.Type,
		Color:       req.Color,
		Icon:        req.Icon,
		Description: req.Description,
		SortOrder:   req.SortOrder,
		IsActive:    true,
	}

	if err := s.db.Create(category).Error; err != nil {
		return nil, fmt.Errorf("创建分类失败: %w", err)
	}

	return category.ToResponse(), nil
}

// GetCategoryByID 根据ID获取分类
func (s *CategoryService) GetCategoryByID(id string) (*models.CategoryResponse, error) {
	var category models.Category
	if err := s.db.First(&category, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("分类不存在")
		}
		return nil, fmt.Errorf("查询分类失败: %w", err)
	}

	return category.ToResponse(), nil
}

// GetCategories 获取分类列表
func (s *CategoryService) GetCategories(categoryType *models.CategoryType, isActive *bool) ([]*models.CategoryResponse, error) {
	query := s.db.Model(&models.Category{})

	if categoryType != nil {
		query = query.Where("type = ?", *categoryType)
	}
	if isActive != nil {
		query = query.Where("is_active = ?", *isActive)
	}

	query = query.Order("sort_order ASC, name ASC")

	var categories []models.Category
	if err := query.Find(&categories).Error; err != nil {
		return nil, fmt.Errorf("查询分类列表失败: %w", err)
	}

	responses := make([]*models.CategoryResponse, len(categories))
	for i, category := range categories {
		responses[i] = category.ToResponse()
	}

	return responses, nil
}

// UpdateCategory 更新分类
func (s *CategoryService) UpdateCategory(id string, req *models.CategoryUpdateRequest) (*models.CategoryResponse, error) {
	var category models.Category
	if err := s.db.First(&category, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("分类不存在")
		}
		return nil, fmt.Errorf("查询分类失败: %w", err)
	}

	// 更新字段
	if req.Name != nil {
		category.Name = *req.Name
	}
	if req.Color != nil {
		category.Color = *req.Color
	}
	if req.Icon != nil {
		category.Icon = *req.Icon
	}
	if req.Description != nil {
		category.Description = *req.Description
	}
	if req.IsActive != nil {
		category.IsActive = *req.IsActive
	}
	if req.SortOrder != nil {
		category.SortOrder = *req.SortOrder
	}

	if err := s.db.Save(&category).Error; err != nil {
		return nil, fmt.Errorf("更新分类失败: %w", err)
	}

	return category.ToResponse(), nil
}

// DeleteCategory 删除分类
func (s *CategoryService) DeleteCategory(id string) error {
	var category models.Category
	if err := s.db.First(&category, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("分类不存在")
		}
		return fmt.Errorf("查询分类失败: %w", err)
	}

	// 检查是否可以删除
	if err := category.CanDelete(s.db); err != nil {
		return err
	}

	if err := s.db.Delete(&category).Error; err != nil {
		return fmt.Errorf("删除分类失败: %w", err)
	}

	return nil
}
