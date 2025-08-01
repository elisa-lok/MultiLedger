package services

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
	"time"

	"multi-currency-accounting/internal/models"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/suite"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

type BackupServiceTestSuite struct {
	suite.Suite
	db            *gorm.DB
	backupService *BackupService
	tempDir       string
}

func (suite *BackupServiceTestSuite) SetupTest() {
	// 创建内存数据库
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	suite.Require().NoError(err)

	// 自动迁移
	err = db.AutoMigrate(&models.User{}, &models.Account{}, &models.Transaction{}, &models.ExchangeRate{})
	suite.Require().NoError(err)

	// 创建备份服务
	backupService := NewBackupService(db)

	// 创建临时目录
	tempDir, err := os.MkdirTemp("", "backup_test_")
	suite.Require().NoError(err)

	suite.db = db
	suite.backupService = backupService
	suite.tempDir = tempDir

	// 创建测试数据
	suite.createTestData()
}

func (suite *BackupServiceTestSuite) TearDownTest() {
	// 清理临时目录
	os.RemoveAll(suite.tempDir)

	// 清理数据库连接
	sqlDB, _ := suite.db.DB()
	sqlDB.Close()
}

func (suite *BackupServiceTestSuite) createTestData() {
	// 创建测试用户
	user := &models.User{
		Username:  "testuser",
		Email:     "test@example.com",
		FirstName: "Test",
		LastName:  "User",
		IsActive:  true,
		Role:      "user",
	}
	suite.db.Create(user)

	// 创建测试账户
	account := &models.Account{
		ID:       "test-account-id",
		Name:     "Test Account",
		Type:     models.AccountTypeChecking,
		Currency: "USD",
		Balance:  1000.00,
		UserID:   &user.ID,
	}
	suite.db.Create(account)

	// 创建测试交易
	transaction := &models.Transaction{
		ID:          "test-transaction-id",
		Type:        models.TransactionTypeExpense,
		Amount:      100.00,
		Currency:    "USD",
		Description: "Test Transaction",
		Date:        time.Now(),
		AccountID:   account.ID,
		UserID:      &user.ID,
	}
	suite.db.Create(transaction)

	// 创建测试汇率
	exchangeRate := &models.ExchangeRate{
		BaseCurrency:   "USD",
		TargetCurrency: "EUR",
		Rate:           0.85,
		Date:           time.Now(),
		Provider:       "test",
	}
	suite.db.Create(exchangeRate)
}

func (suite *BackupServiceTestSuite) TestCreateBackup() {
	options := &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		OutputPath:           suite.tempDir,
		Compress:             false,
	}

	backupPath, err := suite.backupService.CreateBackup(options)

	assert.NoError(suite.T(), err)
	assert.NotEmpty(suite.T(), backupPath)
	assert.FileExists(suite.T(), backupPath)

	// 验证备份文件内容
	data, err := os.ReadFile(backupPath)
	assert.NoError(suite.T(), err)

	var backupData BackupData
	err = json.Unmarshal(data, &backupData)
	assert.NoError(suite.T(), err)

	// 验证备份元数据
	assert.Equal(suite.T(), "1.0", backupData.Metadata.Version)
	assert.False(suite.T(), backupData.Metadata.CreatedAt.IsZero())
	assert.Equal(suite.T(), 1, backupData.Metadata.RecordCounts["users"])
	assert.Equal(suite.T(), 1, backupData.Metadata.RecordCounts["accounts"])
	assert.Equal(suite.T(), 1, backupData.Metadata.RecordCounts["transactions"])
	assert.Equal(suite.T(), 1, backupData.Metadata.RecordCounts["exchange_rates"])

	// 验证备份数据
	assert.Len(suite.T(), backupData.Users, 1)
	assert.Len(suite.T(), backupData.Accounts, 1)
	assert.Len(suite.T(), backupData.Transactions, 1)
	assert.Len(suite.T(), backupData.ExchangeRates, 1)

	// 验证敏感信息已被清理
	assert.Empty(suite.T(), backupData.Users[0].Password)
}

func (suite *BackupServiceTestSuite) TestCreateCompressedBackup() {
	options := &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		OutputPath:           suite.tempDir,
		Compress:             true,
	}

	backupPath, err := suite.backupService.CreateBackup(options)

	assert.NoError(suite.T(), err)
	assert.NotEmpty(suite.T(), backupPath)
	assert.FileExists(suite.T(), backupPath)
	assert.Equal(suite.T(), ".zip", filepath.Ext(backupPath))
}

func (suite *BackupServiceTestSuite) TestCreateUserSpecificBackup() {
	var user models.User
	suite.db.First(&user)

	options := &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		UserID:               &user.ID,
		OutputPath:           suite.tempDir,
		Compress:             false,
	}

	backupPath, err := suite.backupService.CreateBackup(options)

	assert.NoError(suite.T(), err)
	assert.FileExists(suite.T(), backupPath)

	// 验证只包含指定用户的数据
	data, err := os.ReadFile(backupPath)
	assert.NoError(suite.T(), err)

	var backupData BackupData
	err = json.Unmarshal(data, &backupData)
	assert.NoError(suite.T(), err)

	assert.Len(suite.T(), backupData.Users, 1)
	assert.Equal(suite.T(), user.ID, backupData.Users[0].ID)
}

func (suite *BackupServiceTestSuite) TestRestoreBackup() {
	// 先创建备份
	options := &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		OutputPath:           suite.tempDir,
		Compress:             false,
	}

	backupPath, err := suite.backupService.CreateBackup(options)
	suite.Require().NoError(err)

	// 清空数据库
	suite.db.Exec("DELETE FROM transactions")
	suite.db.Exec("DELETE FROM accounts")
	suite.db.Exec("DELETE FROM users")
	suite.db.Exec("DELETE FROM exchange_rates")

	// 恢复备份
	restoreOptions := &RestoreOptions{
		BackupFilePath:       backupPath,
		RestoreUsers:         true,
		RestoreAccounts:      true,
		RestoreTransactions:  true,
		RestoreExchangeRates: true,
		ClearExistingData:    false,
	}

	err = suite.backupService.RestoreBackup(restoreOptions)
	assert.NoError(suite.T(), err)

	// 验证数据已恢复
	var userCount, accountCount, transactionCount, exchangeRateCount int64
	suite.db.Model(&models.User{}).Count(&userCount)
	suite.db.Model(&models.Account{}).Count(&accountCount)
	suite.db.Model(&models.Transaction{}).Count(&transactionCount)
	suite.db.Model(&models.ExchangeRate{}).Count(&exchangeRateCount)

	assert.Equal(suite.T(), int64(1), userCount)
	assert.Equal(suite.T(), int64(1), accountCount)
	assert.Equal(suite.T(), int64(1), transactionCount)
	assert.Equal(suite.T(), int64(1), exchangeRateCount)
}

func (suite *BackupServiceTestSuite) TestRestoreCompressedBackup() {
	// 创建压缩备份
	options := &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		OutputPath:           suite.tempDir,
		Compress:             true,
	}

	backupPath, err := suite.backupService.CreateBackup(options)
	suite.Require().NoError(err)

	// 清空数据库
	suite.db.Exec("DELETE FROM transactions")
	suite.db.Exec("DELETE FROM accounts")
	suite.db.Exec("DELETE FROM users")
	suite.db.Exec("DELETE FROM exchange_rates")

	// 恢复压缩备份
	restoreOptions := &RestoreOptions{
		BackupFilePath:       backupPath,
		RestoreUsers:         true,
		RestoreAccounts:      true,
		RestoreTransactions:  true,
		RestoreExchangeRates: true,
		ClearExistingData:    false,
	}

	err = suite.backupService.RestoreBackup(restoreOptions)
	assert.NoError(suite.T(), err)

	// 验证数据已恢复
	var userCount int64
	suite.db.Model(&models.User{}).Count(&userCount)
	assert.Equal(suite.T(), int64(1), userCount)
}

func (suite *BackupServiceTestSuite) TestGetBackupInfo() {
	options := &BackupOptions{
		IncludeUsers:         true,
		IncludeAccounts:      true,
		IncludeTransactions:  true,
		IncludeExchangeRates: true,
		OutputPath:           suite.tempDir,
		Compress:             false,
	}

	backupPath, err := suite.backupService.CreateBackup(options)
	suite.Require().NoError(err)

	// 获取备份信息
	backupInfo, err := suite.backupService.GetBackupInfo(backupPath)

	assert.NoError(suite.T(), err)
	assert.NotNil(suite.T(), backupInfo)
	assert.Equal(suite.T(), "1.0", backupInfo.Version)
	assert.False(suite.T(), backupInfo.CreatedAt.IsZero())
	assert.Equal(suite.T(), 1, backupInfo.RecordCounts["users"])
}

func (suite *BackupServiceTestSuite) TestListBackups() {
	// 创建几个备份文件
	for i := 0; i < 3; i++ {
		options := &BackupOptions{
			IncludeUsers: true,
			OutputPath:   suite.tempDir,
			Compress:     i%2 == 0, // 交替创建压缩和非压缩备份
		}
		_, err := suite.backupService.CreateBackup(options)
		suite.Require().NoError(err)
		time.Sleep(10 * time.Millisecond) // 确保文件名不同
	}

	// 列出备份文件
	backupFiles, err := suite.backupService.ListBackups(suite.tempDir)

	assert.NoError(suite.T(), err)
	assert.Len(suite.T(), backupFiles, 3)
}

func (suite *BackupServiceTestSuite) TestValidateBackupData() {
	// 测试有效的备份数据
	validData := &BackupData{
		Metadata: BackupMetadata{
			Version:   "1.0",
			CreatedAt: time.Now(),
		},
	}

	err := suite.backupService.validateBackupData(validData)
	assert.NoError(suite.T(), err)

	// 测试无效的备份数据
	invalidData := &BackupData{
		Metadata: BackupMetadata{
			Version: "", // 缺少版本信息
		},
	}

	err = suite.backupService.validateBackupData(invalidData)
	assert.Error(suite.T(), err)
}

func TestBackupServiceTestSuite(t *testing.T) {
	suite.Run(t, new(BackupServiceTestSuite))
}
