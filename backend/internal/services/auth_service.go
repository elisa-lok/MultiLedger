package services

import (
	"errors"
	"fmt"
	"time"

	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/utils"

	"gorm.io/gorm"
)

// AuthService 认证服务
type AuthService struct {
	db            *gorm.DB
	jwtManager    *utils.JWTManager
	cryptoManager *utils.CryptoManager
}

// NewAuthService 创建认证服务
func NewAuthService(db *gorm.DB, jwtManager *utils.JWTManager, cryptoManager *utils.CryptoManager) *AuthService {
	return &AuthService{
		db:            db,
		jwtManager:    jwtManager,
		cryptoManager: cryptoManager,
	}
}

// Register 用户注册
func (s *AuthService) Register(req *models.UserCreateRequest) (*models.UserResponse, error) {
	// 检查用户名是否已存在
	var existingUser models.User
	if err := s.db.Where("username = ? OR email = ?", req.Username, req.Email).First(&existingUser).Error; err == nil {
		if existingUser.Username == req.Username {
			return nil, errors.New("用户名已存在")
		}
		if existingUser.Email == req.Email {
			return nil, errors.New("邮箱已存在")
		}
	}

	// 创建新用户
	user := &models.User{
		Username:   req.Username,
		Email:      req.Email,
		Password:   req.Password, // 将在BeforeCreate钩子中加密
		Language:   req.Language,
		Currency:   req.Currency,
		IsActive:   true,
		IsVerified: false,
		Role:       "user",
	}

	// 设置默认值
	if user.Language == "" {
		user.Language = "zh-CN"
	}
	if user.Currency == "" {
		user.Currency = "CNY"
	}

	// 生成邮箱验证令牌
	verificationToken, err := utils.GenerateSecureToken()
	if err != nil {
		return nil, fmt.Errorf("生成验证令牌失败: %w", err)
	}
	user.EmailVerificationToken = verificationToken
	user.EmailVerificationExpiry = &[]time.Time{time.Now().Add(24 * time.Hour)}[0]

	// 保存用户
	if err := s.db.Create(user).Error; err != nil {
		return nil, fmt.Errorf("创建用户失败: %w", err)
	}

	// TODO: 发送验证邮件
	// s.sendVerificationEmail(user.Email, verificationToken)

	return user.ToResponse(), nil
}

// RegisterWithToken 用户注册并返回token
func (s *AuthService) RegisterWithToken(req *models.UserCreateRequest) (*utils.TokenResponse, *models.UserResponse, error) {
	// 检查用户名是否已存在
	var existingUser models.User
	if err := s.db.Where("username = ? OR email = ?", req.Username, req.Email).First(&existingUser).Error; err == nil {
		if existingUser.Username == req.Username {
			return nil, nil, errors.New("用户名已存在")
		}
		if existingUser.Email == req.Email {
			return nil, nil, errors.New("邮箱已存在")
		}
	}

	// 创建新用户
	user := &models.User{
		Username:   req.Username,
		Email:      req.Email,
		Password:   req.Password, // 将在BeforeCreate钩子中加密
		Language:   req.Language,
		Currency:   req.Currency,
		IsActive:   true,
		IsVerified: false,
		Role:       "user",
	}

	// 设置默认值
	if user.Language == "" {
		user.Language = "zh-CN"
	}
	if user.Currency == "" {
		user.Currency = "CNY"
	}

	// 生成邮箱验证令牌
	verificationToken, err := utils.GenerateSecureToken()
	if err != nil {
		return nil, nil, fmt.Errorf("生成验证令牌失败: %w", err)
	}
	user.EmailVerificationToken = verificationToken
	user.EmailVerificationExpiry = &[]time.Time{time.Now().Add(24 * time.Hour)}[0]

	// 保存用户
	if err := s.db.Create(user).Error; err != nil {
		return nil, nil, fmt.Errorf("创建用户失败: %w", err)
	}

	// 生成JWT令牌
	tokenResponse, err := s.jwtManager.GenerateTokenResponse(
		user.ID,
		user.Username,
		user.Email,
		user.Role,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("生成令牌失败: %w", err)
	}

	// TODO: 发送验证邮件
	// s.sendVerificationEmail(user.Email, verificationToken)

	return tokenResponse, user.ToResponse(), nil
}

// Login 用户登录
func (s *AuthService) Login(req *models.UserLoginRequest) (*utils.TokenResponse, *models.UserResponse, error) {
	// 查找用户（支持邮箱登录）
	var user models.User
	if err := s.db.Where("email = ?", req.Email).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil, errors.New("邮箱或密码错误")
		}
		return nil, nil, fmt.Errorf("查询用户失败: %w", err)
	}

	// 检查用户状态
	if !user.IsActive {
		return nil, nil, errors.New("账户已被禁用")
	}

	// 验证密码
	if !user.CheckPassword(req.Password) {
		return nil, nil, errors.New("邮箱或密码错误")
	}

	// 更新最后登录时间
	now := time.Now()
	user.LastLoginAt = &now
	s.db.Save(&user)

	// 生成JWT令牌
	tokenResponse, err := s.jwtManager.GenerateTokenResponse(
		user.ID,
		user.Username,
		user.Email,
		user.Role,
	)
	if err != nil {
		return nil, nil, fmt.Errorf("生成令牌失败: %w", err)
	}

	return tokenResponse, user.ToResponse(), nil
}

// VerifyToken 验证令牌
func (s *AuthService) VerifyToken(tokenString string) (*models.User, error) {
	claims, err := s.jwtManager.VerifyToken(tokenString)
	if err != nil {
		return nil, fmt.Errorf("令牌验证失败: %w", err)
	}

	// 查找用户
	var user models.User
	if err := s.db.First(&user, claims.UserID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("用户不存在")
		}
		return nil, fmt.Errorf("查询用户失败: %w", err)
	}

	// 检查用户状态
	if !user.IsActive {
		return nil, errors.New("账户已被禁用")
	}

	return &user, nil
}

// RefreshToken 刷新令牌
func (s *AuthService) RefreshToken(tokenString string) (*utils.TokenResponse, error) {
	newToken, err := s.jwtManager.RefreshToken(tokenString)
	if err != nil {
		return nil, fmt.Errorf("刷新令牌失败: %w", err)
	}

	// 验证新令牌并获取用户信息
	claims, err := s.jwtManager.VerifyToken(newToken)
	if err != nil {
		return nil, fmt.Errorf("验证新令牌失败: %w", err)
	}

	// 生成完整的令牌响应
	return s.jwtManager.GenerateTokenResponse(
		claims.UserID,
		claims.Username,
		claims.Email,
		claims.Role,
	)
}

// ChangePassword 修改密码
func (s *AuthService) ChangePassword(userID uint, req *models.UserChangePasswordRequest) error {
	// 查找用户
	var user models.User
	if err := s.db.First(&user, userID).Error; err != nil {
		return fmt.Errorf("查询用户失败: %w", err)
	}

	// 验证当前密码
	if !user.CheckPassword(req.CurrentPassword) {
		return errors.New("当前密码错误")
	}

	// 更新密码
	user.Password = req.NewPassword // 将在BeforeUpdate钩子中加密
	if err := s.db.Save(&user).Error; err != nil {
		return fmt.Errorf("更新密码失败: %w", err)
	}

	return nil
}

// RequestPasswordReset 请求密码重置
func (s *AuthService) RequestPasswordReset(req *models.UserResetPasswordRequest) error {
	// 查找用户
	var user models.User
	if err := s.db.Where("email = ?", req.Email).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			// 为了安全，即使用户不存在也返回成功
			return nil
		}
		return fmt.Errorf("查询用户失败: %w", err)
	}

	// 生成重置令牌
	resetToken, err := utils.GenerateSecureToken()
	if err != nil {
		return fmt.Errorf("生成重置令牌失败: %w", err)
	}

	// 更新用户重置令牌
	user.PasswordResetToken = resetToken
	user.PasswordResetExpiry = &[]time.Time{time.Now().Add(1 * time.Hour)}[0] // 1小时有效期
	if err := s.db.Save(&user).Error; err != nil {
		return fmt.Errorf("保存重置令牌失败: %w", err)
	}

	// TODO: 发送重置邮件
	// s.sendPasswordResetEmail(user.Email, resetToken)

	return nil
}

// ConfirmPasswordReset 确认密码重置
func (s *AuthService) ConfirmPasswordReset(req *models.UserConfirmResetPasswordRequest) error {
	// 查找用户
	var user models.User
	if err := s.db.Where("password_reset_token = ?", req.Token).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("无效的重置令牌")
		}
		return fmt.Errorf("查询用户失败: %w", err)
	}

	// 检查令牌是否过期
	if user.PasswordResetExpiry == nil || time.Now().After(*user.PasswordResetExpiry) {
		return errors.New("重置令牌已过期")
	}

	// 更新密码并清除重置令牌
	user.Password = req.NewPassword // 将在BeforeUpdate钩子中加密
	user.PasswordResetToken = ""
	user.PasswordResetExpiry = nil
	if err := s.db.Save(&user).Error; err != nil {
		return fmt.Errorf("更新密码失败: %w", err)
	}

	return nil
}

// VerifyEmail 验证邮箱
func (s *AuthService) VerifyEmail(token string) error {
	// 查找用户
	var user models.User
	if err := s.db.Where("email_verification_token = ?", token).First(&user).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("无效的验证令牌")
		}
		return fmt.Errorf("查询用户失败: %w", err)
	}

	// 检查令牌是否过期
	if user.EmailVerificationExpiry == nil || time.Now().After(*user.EmailVerificationExpiry) {
		return errors.New("验证令牌已过期")
	}

	// 更新用户验证状态
	user.IsVerified = true
	user.EmailVerificationToken = ""
	user.EmailVerificationExpiry = nil
	if err := s.db.Save(&user).Error; err != nil {
		return fmt.Errorf("更新用户状态失败: %w", err)
	}

	return nil
}

// GetUserProfile 获取用户资料
func (s *AuthService) GetUserProfile(userID uint) (*models.UserResponse, error) {
	var user models.User
	if err := s.db.First(&user, userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("用户不存在")
		}
		return nil, fmt.Errorf("查询用户失败: %w", err)
	}

	return user.ToResponse(), nil
}

// UpdateUserProfile 更新用户资料
func (s *AuthService) UpdateUserProfile(userID uint, req *models.UserUpdateRequest) (*models.UserResponse, error) {
	var user models.User
	if err := s.db.First(&user, userID).Error; err != nil {
		return nil, fmt.Errorf("查询用户失败: %w", err)
	}

	// 更新字段
	user.FirstName = req.FirstName
	user.LastName = req.LastName
	user.Avatar = req.Avatar
	user.Language = req.Language
	user.Timezone = req.Timezone
	user.Currency = req.Currency
	user.DateFormat = req.DateFormat
	user.NumberFormat = req.NumberFormat

	if err := s.db.Save(&user).Error; err != nil {
		return nil, fmt.Errorf("更新用户资料失败: %w", err)
	}

	return user.ToResponse(), nil
}
