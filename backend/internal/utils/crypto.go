package utils

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"io"
	"time"

	"golang.org/x/crypto/bcrypt"
)

// CryptoManager 加密管理器
type CryptoManager struct {
	key []byte
}

// NewCryptoManager 创建加密管理器
func NewCryptoManager(secretKey string) *CryptoManager {
	// 使用SHA256生成32字节的密钥
	hash := sha256.Sum256([]byte(secretKey))
	return &CryptoManager{
		key: hash[:],
	}
}

// Encrypt 加密数据
func (cm *CryptoManager) Encrypt(plaintext string) (string, error) {
	if plaintext == "" {
		return "", nil
	}

	block, err := aes.NewCipher(cm.key)
	if err != nil {
		return "", err
	}

	// 创建GCM模式
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	// 生成随机nonce
	nonce := make([]byte, gcm.NonceSize())
	if _, err = io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}

	// 加密数据
	ciphertext := gcm.Seal(nonce, nonce, []byte(plaintext), nil)

	// 返回base64编码的结果
	return base64.StdEncoding.EncodeToString(ciphertext), nil
}

// Decrypt 解密数据
func (cm *CryptoManager) Decrypt(ciphertext string) (string, error) {
	if ciphertext == "" {
		return "", nil
	}

	// 解码base64
	data, err := base64.StdEncoding.DecodeString(ciphertext)
	if err != nil {
		return "", err
	}

	block, err := aes.NewCipher(cm.key)
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonceSize := gcm.NonceSize()
	if len(data) < nonceSize {
		return "", errors.New("ciphertext too short")
	}

	nonce, cipherData := data[:nonceSize], data[nonceSize:]
	plaintext, err := gcm.Open(nil, nonce, cipherData, nil)
	if err != nil {
		return "", err
	}

	return string(plaintext), nil
}

// HashPassword 哈希密码
func HashPassword(password string) (string, error) {
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", err
	}
	return string(hashedPassword), nil
}

// CheckPassword 验证密码
func CheckPassword(hashedPassword, password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
	return err == nil
}

// GenerateRandomToken 生成随机令牌
func GenerateRandomToken(length int) (string, error) {
	bytes := make([]byte, length)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return hex.EncodeToString(bytes), nil
}

// GenerateSecureToken 生成安全令牌（用于密码重置等）
func GenerateSecureToken() (string, error) {
	return GenerateRandomToken(32) // 64字符的十六进制字符串
}

// HashData 哈希数据（用于数据完整性验证）
func HashData(data string) string {
	hash := sha256.Sum256([]byte(data))
	return hex.EncodeToString(hash[:])
}

// VerifyDataHash 验证数据哈希
func VerifyDataHash(data, hash string) bool {
	return HashData(data) == hash
}

// TokenWithExpiry 带过期时间的令牌
type TokenWithExpiry struct {
	Token     string    `json:"token"`
	ExpiresAt time.Time `json:"expires_at"`
}

// GenerateTokenWithExpiry 生成带过期时间的令牌
func GenerateTokenWithExpiry(duration time.Duration) (*TokenWithExpiry, error) {
	token, err := GenerateSecureToken()
	if err != nil {
		return nil, err
	}

	return &TokenWithExpiry{
		Token:     token,
		ExpiresAt: time.Now().Add(duration),
	}, nil
}

// IsExpired 检查令牌是否过期
func (t *TokenWithExpiry) IsExpired() bool {
	return time.Now().After(t.ExpiresAt)
}

// EncryptSensitiveData 加密敏感数据（如银行账号等）
func (cm *CryptoManager) EncryptSensitiveData(data map[string]interface{}) (map[string]interface{}, error) {
	result := make(map[string]interface{})

	for key, value := range data {
		if str, ok := value.(string); ok && str != "" {
			encrypted, err := cm.Encrypt(str)
			if err != nil {
				return nil, err
			}
			result[key] = encrypted
		} else {
			result[key] = value
		}
	}

	return result, nil
}

// DecryptSensitiveData 解密敏感数据
func (cm *CryptoManager) DecryptSensitiveData(data map[string]interface{}) (map[string]interface{}, error) {
	result := make(map[string]interface{})

	for key, value := range data {
		if str, ok := value.(string); ok && str != "" {
			decrypted, err := cm.Decrypt(str)
			if err != nil {
				return nil, err
			}
			result[key] = decrypted
		} else {
			result[key] = value
		}
	}

	return result, nil
}
