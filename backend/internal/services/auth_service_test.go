package services

import (
	"testing"
	"time"

	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/utils"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/suite"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

type AuthServiceTestSuite struct {
	suite.Suite
	db            *gorm.DB
	authService   *AuthService
	jwtManager    *utils.JWTManager
	cryptoManager *utils.CryptoManager
}

func (suite *AuthServiceTestSuite) SetupTest() {
	// 创建内存数据库
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	suite.Require().NoError(err)

	// 自动迁移 - 只迁移User模型
	err = db.AutoMigrate(&models.User{})
	suite.Require().NoError(err)

	// 创建JWT管理器
	jwtManager := utils.NewJWTManager("test-secret-key", 24*time.Hour)

	// 创建加密管理器
	cryptoManager := utils.NewCryptoManager("test-crypto-key")

	// 创建认证服务
	authService := NewAuthService(db, jwtManager, cryptoManager)

	suite.db = db
	suite.authService = authService
	suite.jwtManager = jwtManager
	suite.cryptoManager = cryptoManager
}

func (suite *AuthServiceTestSuite) TearDownTest() {
	// 清理数据库连接
	if suite.db != nil {
		sqlDB, err := suite.db.DB()
		if err == nil && sqlDB != nil {
			sqlDB.Close()
		}
	}
}

func (suite *AuthServiceTestSuite) TestRegister() {
	req := &models.UserCreateRequest{
		Username:  "testuser",
		Email:     "test@example.com",
		Password:  "password123",
		FirstName: "Test",
		LastName:  "User",
		Language:  "zh-CN",
		Currency:  "CNY",
	}

	user, err := suite.authService.Register(req)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), user)
	assert.Equal(suite.T(), req.Username, user.Username)
	assert.Equal(suite.T(), req.Email, user.Email)
	assert.Equal(suite.T(), req.FirstName, user.FirstName)
	assert.Equal(suite.T(), req.LastName, user.LastName)
	assert.True(suite.T(), user.IsActive)
	assert.False(suite.T(), user.IsVerified)
	assert.Equal(suite.T(), "user", user.Role)
}

func (suite *AuthServiceTestSuite) TestRegisterDuplicateUsername() {
	req1 := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test1@example.com",
		Password: "password123",
	}

	req2 := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test2@example.com",
		Password: "password123",
	}

	// 第一次注册应该成功
	_, err := suite.authService.Register(req1)
	assert.NoError(suite.T(), err)

	// 第二次注册应该失败
	_, err = suite.authService.Register(req2)
	assert.Error(suite.T(), err)
	assert.Contains(suite.T(), err.Error(), "用户名已存在")
}

func (suite *AuthServiceTestSuite) TestRegisterDuplicateEmail() {
	req1 := &models.UserCreateRequest{
		Username: "testuser1",
		Email:    "test@example.com",
		Password: "password123",
	}

	req2 := &models.UserCreateRequest{
		Username: "testuser2",
		Email:    "test@example.com",
		Password: "password123",
	}

	// 第一次注册应该成功
	_, err := suite.authService.Register(req1)
	assert.NoError(suite.T(), err)

	// 第二次注册应该失败
	_, err = suite.authService.Register(req2)
	assert.Error(suite.T(), err)
	assert.Contains(suite.T(), err.Error(), "邮箱已存在")
}

func (suite *AuthServiceTestSuite) TestLogin() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	_, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 测试登录
	loginReq := &models.UserLoginRequest{
		Username: "testuser",
		Password: "password123",
	}

	tokenResponse, user, err := suite.authService.Login(loginReq)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), tokenResponse)
	assert.NotNil(suite.T(), user)
	assert.NotEmpty(suite.T(), tokenResponse.AccessToken)
	assert.Equal(suite.T(), "Bearer", tokenResponse.TokenType)
	assert.Equal(suite.T(), registerReq.Username, user.Username)
	assert.Equal(suite.T(), registerReq.Email, user.Email)
}

func (suite *AuthServiceTestSuite) TestLoginWithEmail() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	_, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 使用邮箱登录
	loginReq := &models.UserLoginRequest{
		Username: "test@example.com",
		Password: "password123",
	}

	tokenResponse, user, err := suite.authService.Login(loginReq)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), tokenResponse)
	assert.NotNil(suite.T(), user)
	assert.Equal(suite.T(), registerReq.Username, user.Username)
	assert.Equal(suite.T(), registerReq.Email, user.Email)
}

func (suite *AuthServiceTestSuite) TestLoginInvalidCredentials() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	_, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 测试错误密码
	loginReq := &models.UserLoginRequest{
		Username: "testuser",
		Password: "wrongpassword",
	}

	_, _, err = suite.authService.Login(loginReq)
	assert.Error(suite.T(), err)
	assert.Contains(suite.T(), err.Error(), "用户名或密码错误")
}

func (suite *AuthServiceTestSuite) TestLoginNonexistentUser() {
	loginReq := &models.UserLoginRequest{
		Username: "nonexistent",
		Password: "password123",
	}

	_, _, err := suite.authService.Login(loginReq)
	assert.Error(suite.T(), err)
	assert.Contains(suite.T(), err.Error(), "用户名或密码错误")
}

func (suite *AuthServiceTestSuite) TestVerifyToken() {
	// 先注册并登录用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	_, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	loginReq := &models.UserLoginRequest{
		Username: "testuser",
		Password: "password123",
	}
	tokenResponse, _, err := suite.authService.Login(loginReq)
	suite.Require().NoError(err)

	// 验证令牌
	user, err := suite.authService.VerifyToken(tokenResponse.AccessToken)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), user)
	assert.Equal(suite.T(), registerReq.Username, user.Username)
	assert.Equal(suite.T(), registerReq.Email, user.Email)
}

func (suite *AuthServiceTestSuite) TestVerifyInvalidToken() {
	invalidToken := "invalid.token.here"

	_, err := suite.authService.VerifyToken(invalidToken)
	assert.Error(suite.T(), err)
}

func (suite *AuthServiceTestSuite) TestChangePassword() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "changepassuser",
		Email:    "changepass@example.com",
		Password: "password123",
	}
	userResponse, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)
	suite.T().Logf("注册成功，用户ID: %d", userResponse.ID)

	// 验证用户确实存在于数据库中
	var user models.User
	err = suite.db.Where("username = ?", "changepassuser").First(&user).Error
	if err != nil {
		// 如果找不到用户，打印所有用户来调试
		var allUsers []models.User
		suite.db.Find(&allUsers)
		suite.T().Logf("数据库中的所有用户: %+v", allUsers)
		suite.T().Logf("查询错误: %v", err)
	}
	suite.Require().NoError(err, "用户应该存在于数据库中")

	// 修改密码
	changeReq := &models.UserChangePasswordRequest{
		CurrentPassword: "password123",
		NewPassword:     "newpassword123",
	}

	err = suite.authService.ChangePassword(userResponse.ID, changeReq)
	assert.NoError(suite.T(), err)

	// 验证新密码可以登录
	loginReq := &models.UserLoginRequest{
		Username: "changepassuser",
		Password: "newpassword123",
	}
	_, _, err = suite.authService.Login(loginReq)
	if err != nil {
		// 调试：检查用户是否还在数据库中
		var debugUser models.User
		debugErr := suite.db.Where("username = ?", "changepassuser").First(&debugUser).Error
		suite.T().Logf("登录失败，调试用户查询错误: %v", debugErr)
		if debugErr == nil {
			suite.T().Logf("用户存在，密码哈希: %s", debugUser.Password)
		}
	}
	assert.NoError(suite.T(), err)

	// 验证旧密码不能登录
	loginReq.Password = "password123"
	_, _, err = suite.authService.Login(loginReq)
	assert.Error(suite.T(), err)
}

func (suite *AuthServiceTestSuite) TestChangePasswordWrongCurrentPassword() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	userResponse, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 使用错误的当前密码
	changeReq := &models.UserChangePasswordRequest{
		CurrentPassword: "wrongpassword",
		NewPassword:     "newpassword123",
	}

	err = suite.authService.ChangePassword(userResponse.ID, changeReq)
	assert.Error(suite.T(), err)
	assert.Contains(suite.T(), err.Error(), "当前密码错误")
}

func (suite *AuthServiceTestSuite) TestRequestPasswordReset() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	_, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 请求密码重置
	resetReq := &models.UserResetPasswordRequest{
		Email: "test@example.com",
	}

	err = suite.authService.RequestPasswordReset(resetReq)
	assert.NoError(suite.T(), err)

	// 验证用户的重置令牌已设置
	var user models.User
	err = suite.db.Where("email = ?", "test@example.com").First(&user).Error
	assert.NoError(suite.T(), err)
	assert.NotEmpty(suite.T(), user.PasswordResetToken)
	assert.NotNil(suite.T(), user.PasswordResetExpiry)
}

func (suite *AuthServiceTestSuite) TestRequestPasswordResetNonexistentEmail() {
	resetReq := &models.UserResetPasswordRequest{
		Email: "nonexistent@example.com",
	}

	// 即使邮箱不存在，也应该返回成功（安全考虑）
	err := suite.authService.RequestPasswordReset(resetReq)
	assert.NoError(suite.T(), err)
}

func (suite *AuthServiceTestSuite) TestGetUserProfile() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username:  "testuser",
		Email:     "test@example.com",
		Password:  "password123",
		FirstName: "Test",
		LastName:  "User",
	}
	userResponse, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 获取用户资料
	profile, err := suite.authService.GetUserProfile(userResponse.ID)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), profile)
	assert.Equal(suite.T(), registerReq.Username, profile.Username)
	assert.Equal(suite.T(), registerReq.Email, profile.Email)
	assert.Equal(suite.T(), registerReq.FirstName, profile.FirstName)
	assert.Equal(suite.T(), registerReq.LastName, profile.LastName)
}

func (suite *AuthServiceTestSuite) TestUpdateUserProfile() {
	// 先注册用户
	registerReq := &models.UserCreateRequest{
		Username: "testuser",
		Email:    "test@example.com",
		Password: "password123",
	}
	userResponse, err := suite.authService.Register(registerReq)
	suite.Require().NoError(err)

	// 更新用户资料
	updateReq := &models.UserUpdateRequest{
		FirstName:    "Updated",
		LastName:     "Name",
		Language:     "en-US",
		Currency:     "USD",
		DateFormat:   "MM/DD/YYYY",
		NumberFormat: "1,234.56",
	}

	updatedUser, err := suite.authService.UpdateUserProfile(userResponse.ID, updateReq)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), updatedUser)
	assert.Equal(suite.T(), updateReq.FirstName, updatedUser.FirstName)
	assert.Equal(suite.T(), updateReq.LastName, updatedUser.LastName)
	assert.Equal(suite.T(), updateReq.Language, updatedUser.Language)
	assert.Equal(suite.T(), updateReq.Currency, updatedUser.Currency)
	assert.Equal(suite.T(), updateReq.DateFormat, updatedUser.DateFormat)
	assert.Equal(suite.T(), updateReq.NumberFormat, updatedUser.NumberFormat)
}

func TestAuthServiceTestSuite(t *testing.T) {
	suite.Run(t, new(AuthServiceTestSuite))
}
