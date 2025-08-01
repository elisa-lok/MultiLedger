package services

import (
	"errors"
	"fmt"

	"multi-currency-accounting/internal/models"

	"gorm.io/gorm"
)

// MemberService 成员服务
type MemberService struct {
	db *gorm.DB
}

// NewMemberService 创建成员服务
func NewMemberService(db *gorm.DB) *MemberService {
	return &MemberService{
		db: db,
	}
}

// CreateMember 创建成员
func (s *MemberService) CreateMember(req *models.MemberCreateRequest, userID uint) (*models.MemberResponse, error) {
	member := &models.Member{
		Name:        req.Name,
		Avatar:      req.Avatar,
		Description: req.Description,
		IsActive:    req.IsActive,
		UserID:      &userID,
	}

	// 使用Select明确指定要插入的字段，包括IsActive
	if err := s.db.Select("name", "avatar", "description", "is_active", "user_id").Create(member).Error; err != nil {
		return nil, fmt.Errorf("创建成员失败: %w", err)
	}

	return member.ToResponse(), nil
}

// GetMemberByID 根据ID获取成员
func (s *MemberService) GetMemberByID(id string, userID uint) (*models.MemberResponse, error) {
	var member models.Member
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&member).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("成员不存在")
		}
		return nil, fmt.Errorf("查询成员失败: %w", err)
	}

	return member.ToResponse(), nil
}

// GetMembers 获取成员列表
func (s *MemberService) GetMembers(userID uint, isActive *bool) ([]*models.MemberResponse, error) {
	query := s.db.Model(&models.Member{}).Where("user_id = ?", userID)

	if isActive != nil {
		query = query.Where("is_active = ?", *isActive)
	}

	query = query.Order("name ASC")

	var members []models.Member
	if err := query.Find(&members).Error; err != nil {
		return nil, fmt.Errorf("查询成员列表失败: %w", err)
	}

	responses := make([]*models.MemberResponse, len(members))
	for i, member := range members {
		responses[i] = member.ToResponse()
	}

	return responses, nil
}

// UpdateMember 更新成员
func (s *MemberService) UpdateMember(id string, req *models.MemberUpdateRequest, userID uint) (*models.MemberResponse, error) {
	var member models.Member
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&member).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("成员不存在")
		}
		return nil, fmt.Errorf("查询成员失败: %w", err)
	}

	// 更新字段
	if req.Name != nil {
		member.Name = *req.Name
	}
	if req.Avatar != nil {
		member.Avatar = *req.Avatar
	}

	if req.Description != nil {
		member.Description = *req.Description
	}
	if req.IsActive != nil {
		member.IsActive = *req.IsActive
	}

	if err := s.db.Save(&member).Error; err != nil {
		return nil, fmt.Errorf("更新成员失败: %w", err)
	}

	return member.ToResponse(), nil
}

// DeleteMember 删除成员
func (s *MemberService) DeleteMember(id string, userID uint) error {
	var member models.Member
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&member).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("成员不存在")
		}
		return fmt.Errorf("查询成员失败: %w", err)
	}

	// 检查是否可以删除
	if err := member.CanDelete(s.db); err != nil {
		return err
	}

	if err := s.db.Delete(&member).Error; err != nil {
		return fmt.Errorf("删除成员失败: %w", err)
	}

	return nil
}
