package services

import (
	"errors"
	"fmt"

	"multi-currency-accounting/internal/models"

	"gorm.io/gorm"
)

// AccountService 账户服务
type AccountService struct {
	db *gorm.DB
}

// NewAccountService 创建账户服务
func NewAccountService(db *gorm.DB) *AccountService {
	return &AccountService{
		db: db,
	}
}

// CreateAccount 创建账户
func (s *AccountService) CreateAccount(req *models.AccountCreateRequest, userID uint) (*models.AccountResponse, error) {
	account := &models.Account{
		Name:        req.Name,
		Type:        req.Type,
		Currency:    req.Currency,
		Balance:     req.Balance,
		Description: req.Description,
		IsActive:    true,
		UserID:      &userID,
	}

	if err := s.db.Create(account).Error; err != nil {
		return nil, fmt.Errorf("创建账户失败: %w", err)
	}

	return account.ToResponse(), nil
}

// GetAccountByID 根据ID获取账户
func (s *AccountService) GetAccountByID(id string, userID uint) (*models.AccountResponse, error) {
	var account models.Account
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&account).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("账户不存在")
		}
		return nil, fmt.Errorf("查询账户失败: %w", err)
	}

	return account.ToResponse(), nil
}

// GetAccountsByUserID 获取用户的所有账户
func (s *AccountService) GetAccountsByUserID(userID uint, isActive *bool) ([]*models.AccountResponse, error) {
	var accounts []models.Account
	query := s.db.Where("user_id = ?", userID)

	if isActive != nil {
		query = query.Where("is_active = ?", *isActive)
	}

	if err := query.Order("created_at DESC").Find(&accounts).Error; err != nil {
		return nil, fmt.Errorf("查询账户列表失败: %w", err)
	}

	var responses []*models.AccountResponse
	for _, account := range accounts {
		responses = append(responses, account.ToResponse())
	}

	return responses, nil
}

// UpdateAccount 更新账户
func (s *AccountService) UpdateAccount(id string, req *models.AccountUpdateRequest, userID uint) (*models.AccountResponse, error) {
	var account models.Account
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&account).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("账户不存在")
		}
		return nil, fmt.Errorf("查询账户失败: %w", err)
	}

	// 更新字段
	if req.Name != nil {
		account.Name = *req.Name
	}
	if req.Type != nil {
		account.Type = *req.Type
	}
	if req.Currency != nil {
		account.Currency = *req.Currency
	}
	if req.Balance != nil {
		account.Balance = *req.Balance
	}
	if req.Description != nil {
		account.Description = *req.Description
	}
	if req.IsActive != nil {
		account.IsActive = *req.IsActive
	}

	if err := s.db.Save(&account).Error; err != nil {
		return nil, fmt.Errorf("更新账户失败: %w", err)
	}

	return account.ToResponse(), nil
}

// DeleteAccount 删除账户
func (s *AccountService) DeleteAccount(id string, userID uint) error {
	// 检查账户是否存在
	var account models.Account
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&account).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("账户不存在")
		}
		return fmt.Errorf("查询账户失败: %w", err)
	}

	// 检查是否有关联的交易
	var transactionCount int64
	if err := s.db.Model(&models.Transaction{}).Where("account_id = ? OR to_account_id = ?", id, id).Count(&transactionCount).Error; err != nil {
		return fmt.Errorf("检查关联交易失败: %w", err)
	}

	if transactionCount > 0 {
		return errors.New("该账户存在关联交易，无法删除")
	}

	// 删除账户
	if err := s.db.Delete(&account).Error; err != nil {
		return fmt.Errorf("删除账户失败: %w", err)
	}

	return nil
}

// GetAccountBalance 获取账户余额
func (s *AccountService) GetAccountBalance(id string, userID uint) (float64, error) {
	var account models.Account
	if err := s.db.Select("balance").Where("id = ? AND user_id = ?", id, userID).First(&account).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return 0, errors.New("账户不存在")
		}
		return 0, fmt.Errorf("查询账户余额失败: %w", err)
	}

	return account.Balance, nil
}

// UpdateAccountBalance 更新账户余额
func (s *AccountService) UpdateAccountBalance(id string, balance float64, userID uint) error {
	result := s.db.Model(&models.Account{}).Where("id = ? AND user_id = ?", id, userID).Update("balance", balance)
	if result.Error != nil {
		return fmt.Errorf("更新账户余额失败: %w", result.Error)
	}

	if result.RowsAffected == 0 {
		return errors.New("账户不存在")
	}

	return nil
}

// GetAccountSummary 获取账户汇总信息
func (s *AccountService) GetAccountSummary(userID uint) (*models.AccountSummary, error) {
	var summary models.AccountSummary

	// 获取总账户数
	if err := s.db.Model(&models.Account{}).Where("user_id = ? AND is_active = ?", userID, true).Count(&summary.TotalAccounts).Error; err != nil {
		return nil, fmt.Errorf("查询账户总数失败: %w", err)
	}

	// 按货币分组计算总余额
	var balancesByCurrency []struct {
		Currency     string  `json:"currency"`
		TotalBalance float64 `json:"total_balance"`
	}

	if err := s.db.Model(&models.Account{}).
		Select("currency, SUM(balance) as total_balance").
		Where("user_id = ? AND is_active = ?", userID, true).
		Group("currency").
		Find(&balancesByCurrency).Error; err != nil {
		return nil, fmt.Errorf("查询余额汇总失败: %w", err)
	}

	summary.BalancesByCurrency = make(map[string]float64)
	for _, item := range balancesByCurrency {
		summary.BalancesByCurrency[item.Currency] = item.TotalBalance
	}

	// 按账户类型分组计算数量
	var accountsByType []struct {
		Type  models.AccountType `json:"type"`
		Count int64              `json:"count"`
	}

	if err := s.db.Model(&models.Account{}).
		Select("type, COUNT(*) as count").
		Where("user_id = ? AND is_active = ?", userID, true).
		Group("type").
		Find(&accountsByType).Error; err != nil {
		return nil, fmt.Errorf("查询账户类型统计失败: %w", err)
	}

	summary.AccountsByType = make(map[string]int64)
	for _, item := range accountsByType {
		summary.AccountsByType[string(item.Type)] = item.Count
	}

	return &summary, nil
}

// Transfer 账户间转账
func (s *AccountService) Transfer(req *models.TransferRequest, userID uint) (*models.TransactionResponse, error) {
	// 开始事务
	tx := s.db.Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	// 检查源账户
	var fromAccount models.Account
	if err := tx.Where("id = ? AND user_id = ?", req.FromAccountID, userID).First(&fromAccount).Error; err != nil {
		tx.Rollback()
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("源账户不存在")
		}
		return nil, fmt.Errorf("查询源账户失败: %w", err)
	}

	// 检查目标账户
	var toAccount models.Account
	if err := tx.Where("id = ? AND user_id = ?", req.ToAccountID, userID).First(&toAccount).Error; err != nil {
		tx.Rollback()
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("目标账户不存在")
		}
		return nil, fmt.Errorf("查询目标账户失败: %w", err)
	}

	// 检查余额是否足够
	if fromAccount.Balance < req.Amount {
		tx.Rollback()
		return nil, errors.New("账户余额不足")
	}

	// 更新账户余额
	if err := tx.Model(&fromAccount).Update("balance", fromAccount.Balance-req.Amount).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("更新源账户余额失败: %w", err)
	}

	if err := tx.Model(&toAccount).Update("balance", toAccount.Balance+req.Amount).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("更新目标账户余额失败: %w", err)
	}

	// 创建转账交易记录
	transaction := &models.Transaction{
		Amount:      req.Amount,
		Currency:    fromAccount.Currency,
		Type:        models.TransactionTypeTransfer,
		Category:    "转账",
		AccountID:   req.FromAccountID,
		ToAccountID: &req.ToAccountID,
		Description: req.Description,
		UserID:      &userID,
	}

	if err := tx.Create(transaction).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("创建转账记录失败: %w", err)
	}

	// 提交事务
	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("提交转账事务失败: %w", err)
	}

	return transaction.ToResponse(), nil
}
