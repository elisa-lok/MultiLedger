package services

import (
	"errors"
	"fmt"
	"strings"

	"multi-currency-accounting/internal/models"

	"gorm.io/gorm"
)

// TransactionService 交易服务
type TransactionService struct {
	db *gorm.DB
}

// NewTransactionService 创建交易服务
func NewTransactionService(db *gorm.DB) *TransactionService {
	return &TransactionService{
		db: db,
	}
}

// CreateTransaction 创建交易
func (s *TransactionService) CreateTransaction(req *models.TransactionCreateRequest, userID uint) (*models.TransactionResponse, error) {
	// 创建交易记录
	transaction := &models.Transaction{
		Amount:       req.Amount,
		Currency:     strings.ToUpper(req.Currency),
		Type:         req.Type,
		Category:     req.Category,
		AccountID:    req.AccountID,
		ToAccountID:  req.ToAccountID,
		Description:  req.Description,
		Date:         req.Date,
		ExchangeRate: req.ExchangeRate,
		MemberID:     req.MemberID,
		UserID:       &userID,
	}

	// 设置标签
	if len(req.Tags) > 0 {
		transaction.SetTags(req.Tags)
	}

	// 开始事务
	tx := s.db.Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	// 创建交易记录
	if err := tx.Create(transaction).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("创建交易失败: %w", err)
	}

	// 更新账户余额
	if err := s.updateAccountBalance(tx, transaction); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("更新账户余额失败: %w", err)
	}

	// 提交事务
	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("提交事务失败: %w", err)
	}

	// 重新查询完整数据
	return s.GetTransactionByID(transaction.ID, userID)
}

// GetTransactionByID 根据ID获取交易
func (s *TransactionService) GetTransactionByID(id string, userID uint) (*models.TransactionResponse, error) {
	var transaction models.Transaction
	err := s.db.Preload("Account").Preload("ToAccount").Preload("Member").
		Where("id = ? AND user_id = ?", id, userID).
		First(&transaction).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("交易记录不存在")
		}
		return nil, fmt.Errorf("查询交易失败: %w", err)
	}

	return transaction.ToResponse(), nil
}

// UpdateTransaction 更新交易
func (s *TransactionService) UpdateTransaction(id string, req *models.TransactionUpdateRequest, userID uint) (*models.TransactionResponse, error) {
	// 查找交易
	var transaction models.Transaction
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&transaction).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("交易记录不存在")
		}
		return nil, fmt.Errorf("查询交易失败: %w", err)
	}

	// 保存原始数据用于回滚余额
	originalTransaction := transaction

	// 开始事务
	tx := s.db.Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	// 回滚原交易对余额的影响
	if err := s.revertAccountBalance(tx, &originalTransaction); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("回滚账户余额失败: %w", err)
	}

	// 更新字段
	if req.Amount != nil {
		transaction.Amount = *req.Amount
	}
	if req.Currency != nil {
		transaction.Currency = strings.ToUpper(*req.Currency)
	}
	if req.Type != nil {
		transaction.Type = *req.Type
	}
	if req.Category != nil {
		transaction.Category = *req.Category
	}
	if req.AccountID != nil {
		transaction.AccountID = *req.AccountID
	}
	if req.ToAccountID != nil {
		transaction.ToAccountID = req.ToAccountID
	}
	if req.Description != nil {
		transaction.Description = *req.Description
	}
	if req.Date != nil {
		transaction.Date = *req.Date
	}
	if req.ExchangeRate != nil {
		transaction.ExchangeRate = req.ExchangeRate
	}
	if req.MemberID != nil {
		transaction.MemberID = req.MemberID
	}
	if req.Tags != nil {
		transaction.SetTags(req.Tags)
	}

	// 保存更新
	if err := tx.Save(&transaction).Error; err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("更新交易失败: %w", err)
	}

	// 应用新交易对余额的影响
	if err := s.updateAccountBalance(tx, &transaction); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("更新账户余额失败: %w", err)
	}

	// 提交事务
	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("提交事务失败: %w", err)
	}

	// 重新查询完整数据
	return s.GetTransactionByID(transaction.ID, userID)
}

// DeleteTransaction 删除交易
func (s *TransactionService) DeleteTransaction(id string, userID uint) error {
	// 查找交易
	var transaction models.Transaction
	if err := s.db.Where("id = ? AND user_id = ?", id, userID).First(&transaction).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("交易记录不存在")
		}
		return fmt.Errorf("查询交易失败: %w", err)
	}

	// 开始事务
	tx := s.db.Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	// 回滚交易对余额的影响
	if err := s.revertAccountBalance(tx, &transaction); err != nil {
		tx.Rollback()
		return fmt.Errorf("回滚账户余额失败: %w", err)
	}

	// 删除交易记录
	if err := tx.Delete(&transaction).Error; err != nil {
		tx.Rollback()
		return fmt.Errorf("删除交易失败: %w", err)
	}

	// 提交事务
	if err := tx.Commit().Error; err != nil {
		return fmt.Errorf("提交事务失败: %w", err)
	}

	return nil
}

// SearchTransactions 搜索交易
func (s *TransactionService) SearchTransactions(req *models.TransactionSearchRequest, userID uint) ([]*models.TransactionResponse, int64, error) {
	query := s.db.Model(&models.Transaction{}).Where("user_id = ?", userID)

	// 应用搜索条件
	if req.Type != nil {
		query = query.Where("type = ?", *req.Type)
	}
	if req.Category != nil {
		query = query.Where("category = ?", *req.Category)
	}
	if req.AccountID != nil {
		query = query.Where("account_id = ? OR to_account_id = ?", *req.AccountID, *req.AccountID)
	}
	if req.MemberID != nil {
		query = query.Where("member_id = ?", *req.MemberID)
	}
	if req.StartDate != nil {
		query = query.Where("date >= ?", *req.StartDate)
	}
	if req.EndDate != nil {
		query = query.Where("date <= ?", *req.EndDate)
	}
	if req.MinAmount != nil {
		query = query.Where("amount >= ?", *req.MinAmount)
	}
	if req.MaxAmount != nil {
		query = query.Where("amount <= ?", *req.MaxAmount)
	}
	if req.Currency != nil {
		query = query.Where("currency = ?", strings.ToUpper(*req.Currency))
	}
	if req.Description != nil {
		query = query.Where("description ILIKE ?", "%"+*req.Description+"%")
	}
	if len(req.Tags) > 0 {
		for _, tag := range req.Tags {
			query = query.Where("tags ILIKE ?", "%"+tag+"%")
		}
	}

	// 获取总数
	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("统计交易数量失败: %w", err)
	}

	// 排序
	sortBy := "date"
	if req.SortBy != "" {
		sortBy = req.SortBy
	}
	sortOrder := "desc"
	if req.SortOrder != "" {
		sortOrder = req.SortOrder
	}
	query = query.Order(fmt.Sprintf("%s %s", sortBy, sortOrder))

	// 分页
	if req.Page > 0 && req.PageSize > 0 {
		offset := (req.Page - 1) * req.PageSize
		query = query.Offset(offset).Limit(req.PageSize)
	}

	// 查询数据
	var transactions []models.Transaction
	if err := query.Preload("Account").Preload("ToAccount").Preload("Member").Find(&transactions).Error; err != nil {
		return nil, 0, fmt.Errorf("查询交易失败: %w", err)
	}

	// 转换为响应格式
	responses := make([]*models.TransactionResponse, len(transactions))
	for i, transaction := range transactions {
		responses[i] = transaction.ToResponse()
	}

	return responses, total, nil
}

// Transfer 转账
func (s *TransactionService) Transfer(req *models.TransferRequest, userID uint) (*models.TransactionResponse, error) {
	// 验证账户
	if req.FromAccountID == req.ToAccountID {
		return nil, errors.New("转账的源账户和目标账户不能相同")
	}

	// 创建转账交易
	createReq := &models.TransactionCreateRequest{
		Amount:      req.Amount,
		Currency:    req.Currency,
		Type:        models.TransactionTypeTransfer,
		Category:    "转账",
		AccountID:   req.FromAccountID,
		ToAccountID: &req.ToAccountID,
		Description: req.Description,
		Date:        req.Date,
		MemberID:    req.MemberID,
	}

	return s.CreateTransaction(createReq, userID)
}

// Refund 退款
func (s *TransactionService) Refund(req *models.RefundRequest, userID uint) (*models.TransactionResponse, error) {
	// 查找原始交易
	var originalTransaction models.Transaction
	if err := s.db.Where("id = ? AND user_id = ?", req.OriginalTransactionID, userID).First(&originalTransaction).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("原始交易记录不存在")
		}
		return nil, fmt.Errorf("查询原始交易失败: %w", err)
	}

	// 确定退款金额
	refundAmount := originalTransaction.Amount
	if req.Amount != nil {
		refundAmount = *req.Amount
		if refundAmount > originalTransaction.Amount {
			return nil, errors.New("退款金额不能超过原交易金额")
		}
	}

	// 创建退款交易（统一使用退款类型）
	createReq := &models.TransactionCreateRequest{
		Amount:      refundAmount,
		Currency:    originalTransaction.Currency,
		Type:        models.TransactionTypeRefund,
		Category:    "退款",
		AccountID:   originalTransaction.AccountID,
		Description: fmt.Sprintf("退款: %s - %s", originalTransaction.Description, req.Description),
		Date:        req.Date,
		MemberID:    req.MemberID,
	}

	return s.CreateTransaction(createReq, userID)
}

// updateAccountBalance 更新账户余额
func (s *TransactionService) updateAccountBalance(tx *gorm.DB, transaction *models.Transaction) error {
	switch transaction.Type {
	case models.TransactionTypeIncome:
		// 收入：增加账户余额
		return tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance + ?", transaction.Amount)).Error

	case models.TransactionTypeExpense:
		// 支出：减少账户余额
		return tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance - ?", transaction.Amount)).Error

	case models.TransactionTypeRefund:
		// 退款：增加账户余额（退回资金）
		return tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance + ?", transaction.Amount)).Error

	case models.TransactionTypeTransfer:
		// 转账：减少源账户余额，增加目标账户余额
		if err := tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance - ?", transaction.Amount)).Error; err != nil {
			return err
		}
		return tx.Model(&models.Account{}).
			Where("id = ?", *transaction.ToAccountID).
			UpdateColumn("balance", gorm.Expr("balance + ?", transaction.Amount)).Error
	}

	return nil
}

// revertAccountBalance 回滚账户余额
func (s *TransactionService) revertAccountBalance(tx *gorm.DB, transaction *models.Transaction) error {
	switch transaction.Type {
	case models.TransactionTypeIncome:
		// 回滚收入：减少账户余额
		return tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance - ?", transaction.Amount)).Error

	case models.TransactionTypeExpense:
		// 回滚支出：增加账户余额
		return tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance + ?", transaction.Amount)).Error

	case models.TransactionTypeRefund:
		// 回滚退款：减少账户余额
		return tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance - ?", transaction.Amount)).Error

	case models.TransactionTypeTransfer:
		// 回滚转账：增加源账户余额，减少目标账户余额
		if err := tx.Model(&models.Account{}).
			Where("id = ?", transaction.AccountID).
			UpdateColumn("balance", gorm.Expr("balance + ?", transaction.Amount)).Error; err != nil {
			return err
		}
		return tx.Model(&models.Account{}).
			Where("id = ?", *transaction.ToAccountID).
			UpdateColumn("balance", gorm.Expr("balance - ?", transaction.Amount)).Error
	}

	return nil
}
