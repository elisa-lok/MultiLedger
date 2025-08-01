package services

import (
	"archive/zip"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"time"

	"multi-currency-accounting/internal/models"

	"gorm.io/gorm"
)

// BackupService 备份服务
type BackupService struct {
	db *gorm.DB
}

// NewBackupService 创建备份服务
func NewBackupService(db *gorm.DB) *BackupService {
	return &BackupService{
		db: db,
	}
}

// BackupData 备份数据结构
type BackupData struct {
	Metadata      BackupMetadata        `json:"metadata"`
	Users         []models.User         `json:"users"`
	Accounts      []models.Account      `json:"accounts"`
	Transactions  []models.Transaction  `json:"transactions"`
	ExchangeRates []models.ExchangeRate `json:"exchange_rates"`
}

// BackupMetadata 备份元数据
type BackupMetadata struct {
	Version      string         `json:"version"`
	CreatedAt    time.Time      `json:"created_at"`
	DatabaseURL  string         `json:"database_url,omitempty"`
	RecordCounts map[string]int `json:"record_counts"`
}

// BackupOptions 备份选项
type BackupOptions struct {
	IncludeUsers         bool   `json:"include_users"`
	IncludeAccounts      bool   `json:"include_accounts"`
	IncludeTransactions  bool   `json:"include_transactions"`
	IncludeExchangeRates bool   `json:"include_exchange_rates"`
	UserID               *uint  `json:"user_id,omitempty"` // 如果指定，只备份该用户的数据
	OutputPath           string `json:"output_path"`
	Compress             bool   `json:"compress"`
}

// DefaultBackupOptions 默认备份选项
func DefaultBackupOptions() *BackupOptions {
	return &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		Compress:             true,
	}
}

// CreateBackup 创建备份
func (s *BackupService) CreateBackup(options *BackupOptions) (string, error) {
	if options == nil {
		options = DefaultBackupOptions()
	}

	// 创建备份数据结构
	backupData := &BackupData{
		Metadata: BackupMetadata{
			Version:      "1.0",
			CreatedAt:    time.Now(),
			RecordCounts: make(map[string]int),
		},
	}

	// 备份用户数据
	if options.IncludeUsers {
		var users []models.User
		query := s.db.Model(&models.User{})
		if options.UserID != nil {
			query = query.Where("id = ?", *options.UserID)
		}

		if err := query.Find(&users).Error; err != nil {
			return "", fmt.Errorf("备份用户数据失败: %w", err)
		}

		// 清理敏感信息
		for i := range users {
			users[i].Password = ""
			users[i].PasswordResetToken = ""
			users[i].EmailVerificationToken = ""
		}

		backupData.Users = users
		backupData.Metadata.RecordCounts["users"] = len(users)
	}

	// 备份账户数据
	if options.IncludeAccounts {
		var accounts []models.Account
		query := s.db.Model(&models.Account{})
		if options.UserID != nil {
			query = query.Where("user_id = ?", *options.UserID)
		}

		if err := query.Find(&accounts).Error; err != nil {
			return "", fmt.Errorf("备份账户数据失败: %w", err)
		}

		backupData.Accounts = accounts
		backupData.Metadata.RecordCounts["accounts"] = len(accounts)
	}

	// 备份交易数据
	if options.IncludeTransactions {
		var transactions []models.Transaction
		query := s.db.Model(&models.Transaction{})
		if options.UserID != nil {
			query = query.Where("user_id = ?", *options.UserID)
		}

		if err := query.Find(&transactions).Error; err != nil {
			return "", fmt.Errorf("备份交易数据失败: %w", err)
		}

		backupData.Transactions = transactions
		backupData.Metadata.RecordCounts["transactions"] = len(transactions)
	}

	// 备份汇率数据
	if options.IncludeExchangeRates {
		var exchangeRates []models.ExchangeRate
		if err := s.db.Find(&exchangeRates).Error; err != nil {
			return "", fmt.Errorf("备份汇率数据失败: %w", err)
		}

		backupData.ExchangeRates = exchangeRates
		backupData.Metadata.RecordCounts["exchange_rates"] = len(exchangeRates)
	}

	// 生成备份文件名
	timestamp := time.Now().Format("20060102_150405")
	filename := fmt.Sprintf("backup_%s.json", timestamp)
	if options.OutputPath != "" {
		filename = filepath.Join(options.OutputPath, filename)
	}

	// 序列化数据
	jsonData, err := json.MarshalIndent(backupData, "", "  ")
	if err != nil {
		return "", fmt.Errorf("序列化备份数据失败: %w", err)
	}

	// 如果需要压缩
	if options.Compress {
		zipFilename := filename[:len(filename)-5] + ".zip"
		if err := s.createZipFile(zipFilename, filename, jsonData); err != nil {
			return "", fmt.Errorf("创建压缩备份失败: %w", err)
		}
		return zipFilename, nil
	}

	// 写入文件
	if err := os.WriteFile(filename, jsonData, 0644); err != nil {
		return "", fmt.Errorf("写入备份文件失败: %w", err)
	}

	return filename, nil
}

// createZipFile 创建ZIP压缩文件
func (s *BackupService) createZipFile(zipPath, filename string, data []byte) error {
	zipFile, err := os.Create(zipPath)
	if err != nil {
		return err
	}
	defer zipFile.Close()

	zipWriter := zip.NewWriter(zipFile)
	defer zipWriter.Close()

	writer, err := zipWriter.Create(filepath.Base(filename))
	if err != nil {
		return err
	}

	_, err = writer.Write(data)
	return err
}

// RestoreOptions 恢复选项
type RestoreOptions struct {
	BackupFilePath       string `json:"backup_file_path"`
	RestoreUsers         bool   `json:"restore_users"`
	RestoreAccounts      bool   `json:"restore_accounts"`
	RestoreTransactions  bool   `json:"restore_transactions"`
	RestoreExchangeRates bool   `json:"restore_exchange_rates"`
	ClearExistingData    bool   `json:"clear_existing_data"`
	UserID               *uint  `json:"user_id,omitempty"` // 如果指定，只恢复到该用户
}

// DefaultRestoreOptions 默认恢复选项
func DefaultRestoreOptions(backupFilePath string) *RestoreOptions {
	return &RestoreOptions{
		BackupFilePath:       backupFilePath,
		RestoreUsers:         true,
		RestoreAccounts:      true,
		RestoreTransactions:  true,
		RestoreExchangeRates: true,
		ClearExistingData:    false,
	}
}

// RestoreBackup 恢复备份
func (s *BackupService) RestoreBackup(options *RestoreOptions) error {
	if options == nil {
		return fmt.Errorf("恢复选项不能为空")
	}

	// 读取备份文件
	backupData, err := s.readBackupFile(options.BackupFilePath)
	if err != nil {
		return fmt.Errorf("读取备份文件失败: %w", err)
	}

	// 验证备份数据
	if err := s.validateBackupData(backupData); err != nil {
		return fmt.Errorf("备份数据验证失败: %w", err)
	}

	// 开始事务
	tx := s.db.Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	// 清理现有数据（如果需要）
	if options.ClearExistingData {
		if err := s.clearExistingData(tx, options); err != nil {
			tx.Rollback()
			return fmt.Errorf("清理现有数据失败: %w", err)
		}
	}

	// 恢复用户数据
	if options.RestoreUsers && len(backupData.Users) > 0 {
		if err := s.restoreUsers(tx, backupData.Users, options); err != nil {
			tx.Rollback()
			return fmt.Errorf("恢复用户数据失败: %w", err)
		}
	}

	// 恢复账户数据
	if options.RestoreAccounts && len(backupData.Accounts) > 0 {
		if err := s.restoreAccounts(tx, backupData.Accounts, options); err != nil {
			tx.Rollback()
			return fmt.Errorf("恢复账户数据失败: %w", err)
		}
	}

	// 恢复交易数据
	if options.RestoreTransactions && len(backupData.Transactions) > 0 {
		if err := s.restoreTransactions(tx, backupData.Transactions, options); err != nil {
			tx.Rollback()
			return fmt.Errorf("恢复交易数据失败: %w", err)
		}
	}

	// 恢复汇率数据
	if options.RestoreExchangeRates && len(backupData.ExchangeRates) > 0 {
		if err := s.restoreExchangeRates(tx, backupData.ExchangeRates); err != nil {
			tx.Rollback()
			return fmt.Errorf("恢复汇率数据失败: %w", err)
		}
	}

	// 提交事务
	if err := tx.Commit().Error; err != nil {
		return fmt.Errorf("提交恢复事务失败: %w", err)
	}

	return nil
}

// readBackupFile 读取备份文件
func (s *BackupService) readBackupFile(filePath string) (*BackupData, error) {
	var data []byte
	var err error

	// 检查是否为ZIP文件
	if filepath.Ext(filePath) == ".zip" {
		data, err = s.readZipFile(filePath)
	} else {
		data, err = os.ReadFile(filePath)
	}

	if err != nil {
		return nil, err
	}

	var backupData BackupData
	if err := json.Unmarshal(data, &backupData); err != nil {
		return nil, fmt.Errorf("解析备份数据失败: %w", err)
	}

	return &backupData, nil
}

// readZipFile 读取ZIP文件
func (s *BackupService) readZipFile(zipPath string) ([]byte, error) {
	reader, err := zip.OpenReader(zipPath)
	if err != nil {
		return nil, err
	}
	defer reader.Close()

	if len(reader.File) == 0 {
		return nil, fmt.Errorf("ZIP文件为空")
	}

	file := reader.File[0]
	rc, err := file.Open()
	if err != nil {
		return nil, err
	}
	defer rc.Close()

	return io.ReadAll(rc)
}

// validateBackupData 验证备份数据
func (s *BackupService) validateBackupData(data *BackupData) error {
	if data.Metadata.Version == "" {
		return fmt.Errorf("备份版本信息缺失")
	}

	if data.Metadata.CreatedAt.IsZero() {
		return fmt.Errorf("备份创建时间缺失")
	}

	// 可以添加更多验证逻辑
	return nil
}

// clearExistingData 清理现有数据
func (s *BackupService) clearExistingData(tx *gorm.DB, options *RestoreOptions) error {
	if options.UserID != nil {
		// 只清理指定用户的数据
		if options.RestoreTransactions {
			if err := tx.Where("user_id = ?", *options.UserID).Delete(&models.Transaction{}).Error; err != nil {
				return err
			}
		}
		if options.RestoreAccounts {
			if err := tx.Where("user_id = ?", *options.UserID).Delete(&models.Account{}).Error; err != nil {
				return err
			}
		}
		if options.RestoreUsers {
			if err := tx.Where("id = ?", *options.UserID).Delete(&models.User{}).Error; err != nil {
				return err
			}
		}
	} else {
		// 清理所有数据
		if options.RestoreTransactions {
			if err := tx.Exec("TRUNCATE TABLE transactions RESTART IDENTITY CASCADE").Error; err != nil {
				return err
			}
		}
		if options.RestoreAccounts {
			if err := tx.Exec("TRUNCATE TABLE accounts RESTART IDENTITY CASCADE").Error; err != nil {
				return err
			}
		}
		if options.RestoreUsers {
			if err := tx.Exec("TRUNCATE TABLE users RESTART IDENTITY CASCADE").Error; err != nil {
				return err
			}
		}
		if options.RestoreExchangeRates {
			if err := tx.Exec("TRUNCATE TABLE exchange_rates RESTART IDENTITY CASCADE").Error; err != nil {
				return err
			}
		}
	}

	return nil
}

// restoreUsers 恢复用户数据
func (s *BackupService) restoreUsers(tx *gorm.DB, users []models.User, options *RestoreOptions) error {
	for _, user := range users {
		if options.UserID != nil && user.ID != *options.UserID {
			continue
		}

		// 重置敏感字段
		user.Password = "" // 需要用户重新设置密码
		user.PasswordResetToken = ""
		user.EmailVerificationToken = ""

		if err := tx.Create(&user).Error; err != nil {
			return err
		}
	}
	return nil
}

// restoreAccounts 恢复账户数据
func (s *BackupService) restoreAccounts(tx *gorm.DB, accounts []models.Account, options *RestoreOptions) error {
	for _, account := range accounts {
		if options.UserID != nil && (account.UserID == nil || *account.UserID != *options.UserID) {
			continue
		}

		if err := tx.Create(&account).Error; err != nil {
			return err
		}
	}
	return nil
}

// restoreTransactions 恢复交易数据
func (s *BackupService) restoreTransactions(tx *gorm.DB, transactions []models.Transaction, options *RestoreOptions) error {
	for _, transaction := range transactions {
		if options.UserID != nil && (transaction.UserID == nil || *transaction.UserID != *options.UserID) {
			continue
		}

		if err := tx.Create(&transaction).Error; err != nil {
			return err
		}
	}
	return nil
}

// restoreExchangeRates 恢复汇率数据
func (s *BackupService) restoreExchangeRates(tx *gorm.DB, exchangeRates []models.ExchangeRate) error {
	for _, rate := range exchangeRates {
		if err := tx.Create(&rate).Error; err != nil {
			return err
		}
	}
	return nil
}

// GetBackupInfo 获取备份信息
func (s *BackupService) GetBackupInfo(filePath string) (*BackupMetadata, error) {
	backupData, err := s.readBackupFile(filePath)
	if err != nil {
		return nil, err
	}

	return &backupData.Metadata, nil
}

// ListBackups 列出备份文件
func (s *BackupService) ListBackups(backupDir string) ([]string, error) {
	if backupDir == "" {
		backupDir = "."
	}

	files, err := filepath.Glob(filepath.Join(backupDir, "backup_*.json"))
	if err != nil {
		return nil, err
	}

	zipFiles, err := filepath.Glob(filepath.Join(backupDir, "backup_*.zip"))
	if err != nil {
		return nil, err
	}

	files = append(files, zipFiles...)
	return files, nil
}
