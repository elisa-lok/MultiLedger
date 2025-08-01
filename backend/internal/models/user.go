package models

import (
	"time"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

// User 用户模型
type User struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	// 基本信息
	Username string `json:"username" gorm:"uniqueIndex;not null;size:50" validate:"required,min=3,max=50"`
	Email    string `json:"email" gorm:"uniqueIndex;not null;size:100" validate:"required,email,max=100"`
	Password string `json:"-" gorm:"not null;size:255" validate:"required,min=6"`

	// 个人信息
	FirstName string `json:"first_name" gorm:"size:50" validate:"max=50"`
	LastName  string `json:"last_name" gorm:"size:50" validate:"max=50"`
	Avatar    string `json:"avatar" gorm:"size:255"`

	// 状态和权限
	IsActive    bool   `json:"is_active" gorm:"default:true"`
	IsVerified  bool   `json:"is_verified" gorm:"default:false"`
	Role        string `json:"role" gorm:"default:'user';size:20" validate:"oneof=admin user"`
	Permissions string `json:"permissions" gorm:"type:text"` // JSON格式存储权限列表

	// 安全相关
	LastLoginAt             *time.Time `json:"last_login_at"`
	PasswordResetToken      string     `json:"-" gorm:"size:255"`
	PasswordResetExpiry     *time.Time `json:"-"`
	EmailVerificationToken  string     `json:"-" gorm:"size:255"`
	EmailVerificationExpiry *time.Time `json:"-"`

	// 偏好设置
	Language     string `json:"language" gorm:"default:'zh-CN';size:10"`
	Timezone     string `json:"timezone" gorm:"default:'Asia/Shanghai';size:50"`
	Currency     string `json:"currency" gorm:"default:'CNY';size:3"`
	DateFormat   string `json:"date_format" gorm:"default:'YYYY-MM-DD';size:20"`
	NumberFormat string `json:"number_format" gorm:"default:'1,234.56';size:20"`

	// 关联 - 暂时移除，避免循环依赖问题
	// Accounts     []Account     `json:"accounts,omitempty" gorm:"foreignKey:UserID"`
	// Transactions []Transaction `json:"transactions,omitempty" gorm:"foreignKey:UserID"`
}

// BeforeCreate GORM钩子：创建前处理
func (u *User) BeforeCreate(tx *gorm.DB) error {
	// 加密密码
	if u.Password != "" {
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		u.Password = string(hashedPassword)
	}
	return nil
}

// BeforeUpdate GORM钩子：更新前处理
func (u *User) BeforeUpdate(tx *gorm.DB) error {
	// 如果密码被修改，重新加密
	if tx.Statement.Changed("Password") && u.Password != "" {
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		u.Password = string(hashedPassword)
	}
	return nil
}

// CheckPassword 验证密码
func (u *User) CheckPassword(password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(password))
	return err == nil
}

// GetFullName 获取全名
func (u *User) GetFullName() string {
	if u.FirstName != "" && u.LastName != "" {
		return u.FirstName + " " + u.LastName
	}
	if u.FirstName != "" {
		return u.FirstName
	}
	if u.LastName != "" {
		return u.LastName
	}
	return u.Username
}

// IsAdmin 检查是否为管理员
func (u *User) IsAdmin() bool {
	return u.Role == "admin"
}

// HasPermission 检查是否有特定权限
func (u *User) HasPermission(permission string) bool {
	// 管理员拥有所有权限
	if u.IsAdmin() {
		return true
	}

	// TODO: 实现权限检查逻辑
	// 这里可以解析Permissions字段中的JSON数据
	return false
}

// Sanitize 清理敏感信息
func (u *User) Sanitize() *User {
	u.Password = ""
	u.PasswordResetToken = ""
	u.EmailVerificationToken = ""
	return u
}

// UserCreateRequest 创建用户请求
type UserCreateRequest struct {
	Username string `json:"username" validate:"required,min=3,max=50"`
	Email    string `json:"email" validate:"required,email,max=100"`
	Password string `json:"password" validate:"required,min=6"`
	Language string `json:"language" validate:"omitempty,oneof=zh-CN en-US"`
	Currency string `json:"currency" validate:"omitempty,len=3"`
}

// UserUpdateRequest 更新用户请求
type UserUpdateRequest struct {
	FirstName    string `json:"first_name" validate:"max=50"`
	LastName     string `json:"last_name" validate:"max=50"`
	Avatar       string `json:"avatar" validate:"max=255"`
	Language     string `json:"language" validate:"omitempty,oneof=zh-CN en-US"`
	Timezone     string `json:"timezone" validate:"max=50"`
	Currency     string `json:"currency" validate:"omitempty,len=3"`
	DateFormat   string `json:"date_format" validate:"max=20"`
	NumberFormat string `json:"number_format" validate:"max=20"`
}

// UserLoginRequest 登录请求
type UserLoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required"`
}

// UserChangePasswordRequest 修改密码请求
type UserChangePasswordRequest struct {
	CurrentPassword string `json:"current_password" validate:"required"`
	NewPassword     string `json:"new_password" validate:"required,min=6"`
}

// UserResetPasswordRequest 重置密码请求
type UserResetPasswordRequest struct {
	Email string `json:"email" validate:"required,email"`
}

// UserConfirmResetPasswordRequest 确认重置密码请求
type UserConfirmResetPasswordRequest struct {
	Token       string `json:"token" validate:"required"`
	NewPassword string `json:"new_password" validate:"required,min=6"`
}

// UserResponse 用户响应
type UserResponse struct {
	ID           uint       `json:"id"`
	Username     string     `json:"username"`
	Email        string     `json:"email"`
	FirstName    string     `json:"first_name"`
	LastName     string     `json:"last_name"`
	Avatar       string     `json:"avatar"`
	IsActive     bool       `json:"is_active"`
	IsVerified   bool       `json:"is_verified"`
	Role         string     `json:"role"`
	Language     string     `json:"language"`
	Timezone     string     `json:"timezone"`
	Currency     string     `json:"currency"`
	DateFormat   string     `json:"date_format"`
	NumberFormat string     `json:"number_format"`
	LastLoginAt  *time.Time `json:"last_login_at"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

// ToResponse 转换为响应格式
func (u *User) ToResponse() *UserResponse {
	return &UserResponse{
		ID:           u.ID,
		Username:     u.Username,
		Email:        u.Email,
		FirstName:    u.FirstName,
		LastName:     u.LastName,
		Avatar:       u.Avatar,
		IsActive:     u.IsActive,
		IsVerified:   u.IsVerified,
		Role:         u.Role,
		Language:     u.Language,
		Timezone:     u.Timezone,
		Currency:     u.Currency,
		DateFormat:   u.DateFormat,
		NumberFormat: u.NumberFormat,
		LastLoginAt:  u.LastLoginAt,
		CreatedAt:    u.CreatedAt,
		UpdatedAt:    u.UpdatedAt,
	}
}
