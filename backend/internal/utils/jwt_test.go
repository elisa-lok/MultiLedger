package utils

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestJWTManager_GenerateToken(t *testing.T) {
	manager := NewJWTManager("test-secret-key", 24*time.Hour)

	token, err := manager.GenerateToken(1, "testuser", "test@example.com", "user")

	assert.NoError(t, err)
	assert.NotEmpty(t, token)
}

func TestJWTManager_VerifyToken(t *testing.T) {
	manager := NewJWTManager("test-secret-key", 24*time.Hour)

	// 生成令牌
	token, err := manager.GenerateToken(1, "testuser", "test@example.com", "user")
	assert.NoError(t, err)

	// 验证令牌
	claims, err := manager.VerifyToken(token)

	assert.NoError(t, err)
	assert.NotNil(t, claims)
	assert.Equal(t, uint(1), claims.UserID)
	assert.Equal(t, "testuser", claims.Username)
	assert.Equal(t, "test@example.com", claims.Email)
	assert.Equal(t, "user", claims.Role)
}

func TestJWTManager_VerifyInvalidToken(t *testing.T) {
	manager := NewJWTManager("test-secret-key", 24*time.Hour)

	_, err := manager.VerifyToken("invalid.token.here")

	assert.Error(t, err)
}

func TestJWTManager_VerifyExpiredToken(t *testing.T) {
	// 创建一个很短过期时间的管理器
	manager := NewJWTManager("test-secret-key", 1*time.Millisecond)

	// 生成令牌
	token, err := manager.GenerateToken(1, "testuser", "test@example.com", "user")
	assert.NoError(t, err)

	// 等待令牌过期
	time.Sleep(10 * time.Millisecond)

	// 验证过期令牌
	_, err = manager.VerifyToken(token)

	assert.Error(t, err)
}

func TestJWTManager_RefreshToken(t *testing.T) {
	// 创建一个即将过期的令牌（20分钟，在30分钟刷新窗口内）
	manager := NewJWTManager("test-secret-key", 20*time.Minute)

	// 生成令牌
	token, err := manager.GenerateToken(1, "testuser", "test@example.com", "user")
	assert.NoError(t, err)

	// 等待一秒确保时间戳不同
	time.Sleep(1 * time.Second)

	// 刷新令牌
	newToken, err := manager.RefreshToken(token)

	assert.NoError(t, err)
	assert.NotEmpty(t, newToken)
	assert.NotEqual(t, token, newToken)
}

func TestJWTManager_RefreshTokenNotEligible(t *testing.T) {
	// 创建一个还有很长时间才过期的令牌
	manager := NewJWTManager("test-secret-key", 24*time.Hour)

	// 生成令牌
	token, err := manager.GenerateToken(1, "testuser", "test@example.com", "user")
	assert.NoError(t, err)

	// 尝试刷新令牌（应该失败，因为还没到刷新时间）
	_, err = manager.RefreshToken(token)

	assert.Error(t, err)
	assert.Contains(t, err.Error(), "not eligible for refresh")
}

func TestExtractTokenFromHeader(t *testing.T) {
	tests := []struct {
		name          string
		authHeader    string
		expectedToken string
		expectError   bool
	}{
		{
			name:          "Valid Bearer token",
			authHeader:    "Bearer abc123",
			expectedToken: "abc123",
			expectError:   false,
		},
		{
			name:          "Empty header",
			authHeader:    "",
			expectedToken: "",
			expectError:   true,
		},
		{
			name:          "Invalid format",
			authHeader:    "Basic abc123",
			expectedToken: "",
			expectError:   true,
		},
		{
			name:          "Missing token",
			authHeader:    "Bearer ",
			expectedToken: "",
			expectError:   false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			token, err := ExtractTokenFromHeader(tt.authHeader)

			if tt.expectError {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
				assert.Equal(t, tt.expectedToken, token)
			}
		})
	}
}

func TestJWTManager_GenerateTokenResponse(t *testing.T) {
	manager := NewJWTManager("test-secret-key", 24*time.Hour)

	response, err := manager.GenerateTokenResponse(1, "testuser", "test@example.com", "user")

	assert.NoError(t, err)
	assert.NotNil(t, response)
	assert.NotEmpty(t, response.AccessToken)
	assert.Equal(t, "Bearer", response.TokenType)
	assert.Equal(t, int64(24*60*60), response.ExpiresIn) // 24 hours in seconds
	assert.False(t, response.ExpiresAt.IsZero())
}

func TestJWTManager_DifferentSecretKeys(t *testing.T) {
	manager1 := NewJWTManager("secret-key-1", 24*time.Hour)
	manager2 := NewJWTManager("secret-key-2", 24*time.Hour)

	// 用第一个管理器生成令牌
	token, err := manager1.GenerateToken(1, "testuser", "test@example.com", "user")
	assert.NoError(t, err)

	// 用第二个管理器验证令牌（应该失败）
	_, err = manager2.VerifyToken(token)
	assert.Error(t, err)

	// 用第一个管理器验证令牌（应该成功）
	claims, err := manager1.VerifyToken(token)
	assert.NoError(t, err)
	assert.NotNil(t, claims)
}
