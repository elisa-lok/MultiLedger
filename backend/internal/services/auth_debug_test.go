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

func TestAuthDebug(t *testing.T) {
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
		t.Skipf("跳过调试测试：无法连接到测试数据库: %v", err)
		return
	}

	// 自动迁移所有模型
	err = db.AutoMigrate(&models.User{}, &models.Account{}, &models.Transaction{})
	assert.NoError(t, err)

	// 清理测试数据
	defer func() {
		db.Exec("TRUNCATE TABLE users RESTART IDENTITY CASCADE")
	}()

	// 创建服务
	jwtManager := utils.NewJWTManager("test-secret", 24*time.Hour)
	cryptoManager := utils.NewCryptoManager("test-crypto-key")
	authService := NewAuthService(db, jwtManager, cryptoManager)

	t.Run("Debug Registration and Login", func(t *testing.T) {
		// 1. 注册用户
		registerReq := &models.UserCreateRequest{
			Username: "debuguser",
			Email:    "debug@example.com",
			Password: "password123",
		}

		t.Logf("注册请求: %+v", registerReq)

		user, err := authService.Register(registerReq)
		assert.NoError(t, err)
		assert.NotNil(t, user)

		t.Logf("注册成功，用户: %+v", user)

		// 2. 直接查询数据库验证用户是否存在
		var dbUser models.User
		err = db.Where("username = ?", "debuguser").First(&dbUser).Error
		assert.NoError(t, err)

		t.Logf("数据库中的用户: ID=%d, Username=%s, Email=%s, Password=%s",
			dbUser.ID, dbUser.Username, dbUser.Email, dbUser.Password)

		// 3. 验证密码哈希
		isValidPassword := dbUser.CheckPassword("password123")
		t.Logf("密码验证结果: %v", isValidPassword)
		assert.True(t, isValidPassword)

		// 4. 尝试登录
		loginReq := &models.UserLoginRequest{
			Username: "debuguser",
			Password: "password123",
		}

		t.Logf("登录请求: %+v", loginReq)

		// 手动执行登录查询来调试
		var loginUser models.User
		err = db.Where("username = ? OR email = ?", loginReq.Username, loginReq.Username).First(&loginUser).Error
		if err != nil {
			t.Logf("登录查询失败: %v", err)

			// 查看所有用户
			var allUsers []models.User
			db.Find(&allUsers)
			t.Logf("数据库中所有用户: %+v", allUsers)
		} else {
			t.Logf("登录查询成功，找到用户: %+v", loginUser)
		}

		tokenResponse, userResponse, err := authService.Login(loginReq)
		if err != nil {
			t.Logf("登录失败: %v", err)
		} else {
			t.Logf("登录成功: token=%s, user=%+v", tokenResponse.AccessToken, userResponse)
		}
		assert.NoError(t, err)
	})
}
