package utils

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestCryptoManager_EncryptDecrypt(t *testing.T) {
	manager := NewCryptoManager("test-secret-key")
	plaintext := "Hello, World!"

	// 加密
	ciphertext, err := manager.Encrypt(plaintext)
	assert.NoError(t, err)
	assert.NotEmpty(t, ciphertext)
	assert.NotEqual(t, plaintext, ciphertext)

	// 解密
	decrypted, err := manager.Decrypt(ciphertext)
	assert.NoError(t, err)
	assert.Equal(t, plaintext, decrypted)
}

func TestCryptoManager_EncryptEmptyString(t *testing.T) {
	manager := NewCryptoManager("test-secret-key")

	// 加密空字符串
	ciphertext, err := manager.Encrypt("")
	assert.NoError(t, err)
	assert.Empty(t, ciphertext)

	// 解密空字符串
	decrypted, err := manager.Decrypt("")
	assert.NoError(t, err)
	assert.Empty(t, decrypted)
}

func TestCryptoManager_DecryptInvalidData(t *testing.T) {
	manager := NewCryptoManager("test-secret-key")

	// 尝试解密无效数据
	_, err := manager.Decrypt("invalid-base64-data")
	assert.Error(t, err)
}

func TestCryptoManager_DifferentKeys(t *testing.T) {
	manager1 := NewCryptoManager("secret-key-1")
	manager2 := NewCryptoManager("secret-key-2")
	plaintext := "Hello, World!"

	// 用第一个管理器加密
	ciphertext, err := manager1.Encrypt(plaintext)
	assert.NoError(t, err)

	// 用第二个管理器解密（应该失败）
	_, err = manager2.Decrypt(ciphertext)
	assert.Error(t, err)

	// 用第一个管理器解密（应该成功）
	decrypted, err := manager1.Decrypt(ciphertext)
	assert.NoError(t, err)
	assert.Equal(t, plaintext, decrypted)
}

func TestHashPassword(t *testing.T) {
	password := "password123"

	hashedPassword, err := HashPassword(password)

	assert.NoError(t, err)
	assert.NotEmpty(t, hashedPassword)
	assert.NotEqual(t, password, hashedPassword)
}

func TestCheckPassword(t *testing.T) {
	password := "password123"
	wrongPassword := "wrongpassword"

	hashedPassword, err := HashPassword(password)
	assert.NoError(t, err)

	// 正确密码应该验证成功
	assert.True(t, CheckPassword(hashedPassword, password))

	// 错误密码应该验证失败
	assert.False(t, CheckPassword(hashedPassword, wrongPassword))
}

func TestGenerateRandomToken(t *testing.T) {
	length := 32

	token, err := GenerateRandomToken(length)

	assert.NoError(t, err)
	assert.NotEmpty(t, token)
	assert.Equal(t, length*2, len(token)) // 十六进制编码后长度是原来的2倍
}

func TestGenerateSecureToken(t *testing.T) {
	token, err := GenerateSecureToken()

	assert.NoError(t, err)
	assert.NotEmpty(t, token)
	assert.Equal(t, 64, len(token)) // 32字节的十六进制编码
}

func TestHashData(t *testing.T) {
	data := "test data"

	hash := HashData(data)

	assert.NotEmpty(t, hash)
	assert.Equal(t, 64, len(hash)) // SHA256的十六进制编码长度

	// 相同数据应该产生相同哈希
	hash2 := HashData(data)
	assert.Equal(t, hash, hash2)

	// 不同数据应该产生不同哈希
	hash3 := HashData("different data")
	assert.NotEqual(t, hash, hash3)
}

func TestVerifyDataHash(t *testing.T) {
	data := "test data"
	hash := HashData(data)

	// 正确数据应该验证成功
	assert.True(t, VerifyDataHash(data, hash))

	// 错误数据应该验证失败
	assert.False(t, VerifyDataHash("wrong data", hash))
}

func TestGenerateTokenWithExpiry(t *testing.T) {
	duration := 1 * time.Hour

	tokenWithExpiry, err := GenerateTokenWithExpiry(duration)

	assert.NoError(t, err)
	assert.NotNil(t, tokenWithExpiry)
	assert.NotEmpty(t, tokenWithExpiry.Token)
	assert.False(t, tokenWithExpiry.ExpiresAt.IsZero())
	assert.True(t, tokenWithExpiry.ExpiresAt.After(time.Now()))
}

func TestTokenWithExpiry_IsExpired(t *testing.T) {
	// 创建一个已过期的令牌
	expiredToken := &TokenWithExpiry{
		Token:     "test-token",
		ExpiresAt: time.Now().Add(-1 * time.Hour),
	}
	assert.True(t, expiredToken.IsExpired())

	// 创建一个未过期的令牌
	validToken := &TokenWithExpiry{
		Token:     "test-token",
		ExpiresAt: time.Now().Add(1 * time.Hour),
	}
	assert.False(t, validToken.IsExpired())
}

func TestCryptoManager_EncryptSensitiveData(t *testing.T) {
	manager := NewCryptoManager("test-secret-key")

	data := map[string]interface{}{
		"account_number": "1234567890",
		"bank_name":      "Test Bank",
		"amount":         100.50,
		"empty_field":    "",
	}

	encrypted, err := manager.EncryptSensitiveData(data)

	assert.NoError(t, err)
	assert.NotNil(t, encrypted)

	// 字符串字段应该被加密
	assert.NotEqual(t, data["account_number"], encrypted["account_number"])
	assert.NotEqual(t, data["bank_name"], encrypted["bank_name"])

	// 非字符串字段应该保持不变
	assert.Equal(t, data["amount"], encrypted["amount"])

	// 空字符串应该保持不变
	assert.Equal(t, data["empty_field"], encrypted["empty_field"])
}

func TestCryptoManager_DecryptSensitiveData(t *testing.T) {
	manager := NewCryptoManager("test-secret-key")

	originalData := map[string]interface{}{
		"account_number": "1234567890",
		"bank_name":      "Test Bank",
		"amount":         100.50,
		"empty_field":    "",
	}

	// 先加密
	encrypted, err := manager.EncryptSensitiveData(originalData)
	assert.NoError(t, err)

	// 再解密
	decrypted, err := manager.DecryptSensitiveData(encrypted)
	assert.NoError(t, err)

	// 验证解密后的数据与原始数据相同
	assert.Equal(t, originalData["account_number"], decrypted["account_number"])
	assert.Equal(t, originalData["bank_name"], decrypted["bank_name"])
	assert.Equal(t, originalData["amount"], decrypted["amount"])
	assert.Equal(t, originalData["empty_field"], decrypted["empty_field"])
}

func TestCryptoManager_EncryptDecryptConsistency(t *testing.T) {
	manager := NewCryptoManager("test-secret-key")

	testCases := []string{
		"Hello, World!",
		"中文测试",
		"Special chars: !@#$%^&*()",
		"Numbers: 1234567890",
		"Mixed: Hello世界123!@#",
		"",
	}

	for _, testCase := range testCases {
		encrypted, err := manager.Encrypt(testCase)
		assert.NoError(t, err)

		decrypted, err := manager.Decrypt(encrypted)
		assert.NoError(t, err)

		assert.Equal(t, testCase, decrypted)
	}
}
