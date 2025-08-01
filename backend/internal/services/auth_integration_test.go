package services

import (
	"fmt"
	"os"
	"testing"
	"time"

	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/utils"

	"github.com/stretchr/testify/assert"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func TestAuthIntegration(t *testing.T) {
	// 获取测试数据库配置
	testDBHost := os.Getenv("TEST_DB_HOST")
	if testDBHost == "" {
		testDBHost = "localhost"
	}

	testDBPort := os.Getenv("TEST_DB_PORT")
	if testDBPort == "" {
		testDBPort = "5432"
	}

	testDBUser := os.Getenv("TEST_DB_USER")
	if testDBUser == "" {
		testDBUser = "postgres"
	}

	testDBPassword := os.Getenv("TEST_DB_PASSWORD")
	if testDBPassword == "" {
		testDBPassword = "password"
	}

	testDBName := os.Getenv("TEST_DB_NAME")
	if testDBName == "" {
		testDBName = "multi_currency_test"
	}

	// 创建PostgreSQL连接
	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=Asia/Shanghai",
		testDBHost, testDBUser, testDBPassword, testDBName, testDBPort)

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		t.Skipf("跳过集成测试：无法连接到测试数据库: %v", err)
		return
	}

	// 自动迁移所有模型
	err = db.AutoMigrate(&models.User{}, &models.Account{}, &models.Transaction{})
	assert.NoError(t, err)

	// 清理测试数据
	defer func() {
		db.Exec("TRUNCATE TABLE users, accounts, transactions RESTART IDENTITY CASCADE")
	}()

	// 创建服务
	jwtManager := utils.NewJWTManager("test-secret", 24*time.Hour)
	cryptoManager := utils.NewCryptoManager("test-crypto-key")
	authService := NewAuthService(db, jwtManager, cryptoManager)

	// 测试完整的认证流程
	t.Run("Complete Auth Flow", func(t *testing.T) {
		// 1. 注册用户
		registerReq := &models.UserCreateRequest{
			Username:  "integrationuser",
			Email:     "integration@example.com",
			Password:  "password123",
			FirstName: "Integration",
			LastName:  "Test",
		}

		user, err := authService.Register(registerReq)
		assert.NoError(t, err)
		assert.NotNil(t, user)
		assert.Equal(t, registerReq.Username, user.Username)

		// 2. 登录
		loginReq := &models.UserLoginRequest{
			Username: "integrationuser",
			Password: "password123",
		}

		tokenResponse, userResponse, err := authService.Login(loginReq)
		assert.NoError(t, err)
		assert.NotNil(t, tokenResponse)
		assert.NotNil(t, userResponse)
		assert.NotEmpty(t, tokenResponse.AccessToken)

		// 3. 验证令牌
		verifiedUser, err := authService.VerifyToken(tokenResponse.AccessToken)
		assert.NoError(t, err)
		assert.NotNil(t, verifiedUser)
		assert.Equal(t, user.Username, verifiedUser.Username)

		// 4. 获取用户资料
		profile, err := authService.GetUserProfile(user.ID)
		assert.NoError(t, err)
		assert.NotNil(t, profile)
		assert.Equal(t, user.Username, profile.Username)

		// 5. 更新用户资料
		updateReq := &models.UserUpdateRequest{
			FirstName: "Updated",
			LastName:  "Name",
			Language:  "en-US",
		}

		updatedUser, err := authService.UpdateUserProfile(user.ID, updateReq)
		assert.NoError(t, err)
		assert.Equal(t, "Updated", updatedUser.FirstName)
		assert.Equal(t, "en-US", updatedUser.Language)

		// 6. 修改密码
		changePasswordReq := &models.UserChangePasswordRequest{
			CurrentPassword: "password123",
			NewPassword:     "newpassword456",
		}

		err = authService.ChangePassword(user.ID, changePasswordReq)
		assert.NoError(t, err)

		// 7. 用新密码登录
		loginReq.Password = "newpassword456"
		_, _, err = authService.Login(loginReq)
		assert.NoError(t, err)

		// 8. 用旧密码登录应该失败
		loginReq.Password = "password123"
		_, _, err = authService.Login(loginReq)
		assert.Error(t, err)
	})
}

func TestJWTIntegration(t *testing.T) {
	jwtManager := utils.NewJWTManager("test-secret", 1*time.Hour)

	t.Run("JWT Token Lifecycle", func(t *testing.T) {
		// 生成令牌
		token, err := jwtManager.GenerateToken(1, "testuser", "test@example.com", "user")
		assert.NoError(t, err)
		assert.NotEmpty(t, token)

		// 验证令牌
		claims, err := jwtManager.VerifyToken(token)
		assert.NoError(t, err)
		assert.Equal(t, uint(1), claims.UserID)
		assert.Equal(t, "testuser", claims.Username)
		assert.Equal(t, "test@example.com", claims.Email)
		assert.Equal(t, "user", claims.Role)

		// 生成令牌响应
		tokenResponse, err := jwtManager.GenerateTokenResponse(1, "testuser", "test@example.com", "user")
		assert.NoError(t, err)
		assert.NotEmpty(t, tokenResponse.AccessToken)
		assert.Equal(t, "Bearer", tokenResponse.TokenType)
		assert.True(t, tokenResponse.ExpiresAt.After(time.Now()))
	})
}

func TestCryptoIntegration(t *testing.T) {
	cryptoManager := utils.NewCryptoManager("test-crypto-key")

	t.Run("Encryption Lifecycle", func(t *testing.T) {
		originalData := "sensitive information"

		// 加密
		encrypted, err := cryptoManager.Encrypt(originalData)
		assert.NoError(t, err)
		assert.NotEmpty(t, encrypted)
		assert.NotEqual(t, originalData, encrypted)

		// 解密
		decrypted, err := cryptoManager.Decrypt(encrypted)
		assert.NoError(t, err)
		assert.Equal(t, originalData, decrypted)
	})

	t.Run("Sensitive Data Encryption", func(t *testing.T) {
		data := map[string]interface{}{
			"account_number": "1234567890",
			"bank_name":      "Test Bank",
			"amount":         100.50,
		}

		// 加密敏感数据
		encrypted, err := cryptoManager.EncryptSensitiveData(data)
		assert.NoError(t, err)
		assert.NotEqual(t, data["account_number"], encrypted["account_number"])
		assert.NotEqual(t, data["bank_name"], encrypted["bank_name"])
		assert.Equal(t, data["amount"], encrypted["amount"]) // 数字不加密

		// 解密敏感数据
		decrypted, err := cryptoManager.DecryptSensitiveData(encrypted)
		assert.NoError(t, err)
		assert.Equal(t, data["account_number"], decrypted["account_number"])
		assert.Equal(t, data["bank_name"], decrypted["bank_name"])
		assert.Equal(t, data["amount"], decrypted["amount"])
	})
}
