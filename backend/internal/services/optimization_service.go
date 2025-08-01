package services

import (
	"context"
	"fmt"
	"time"

	"multi-currency-accounting/internal/cache"
	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/monitoring"
	"multi-currency-accounting/internal/utils"

	"gorm.io/gorm"
)

// OptimizationService 优化服务
type OptimizationService struct {
	db     *gorm.DB
	cache  cache.Cache
	logger utils.Logger
}

// NewOptimizationService 创建优化服务
func NewOptimizationService(db *gorm.DB, logger utils.Logger) *OptimizationService {
	return &OptimizationService{
		db:     db,
		cache:  cache.GetTransactionStatsCache(),
		logger: logger,
	}
}

// GetAccountBalanceOptimized 优化的账户余额查询
func (s *OptimizationService) GetAccountBalanceOptimized(ctx context.Context, accountID uint) (float64, error) {
	timer := monitoring.NewTimer("db_query", map[string]string{"operation": "account_balance"})
	defer timer.Stop()

	// 尝试从缓存获取
	cacheKey := cache.CacheKey{}.AccountBalance(accountID)
	if cachedBalance, exists := s.cache.Get(cacheKey); exists {
		monitoring.RecordCacheHit()
		if balance, ok := cachedBalance.(float64); ok {
			return balance, nil
		}
	}
	monitoring.RecordCacheMiss()

	// 从数据库查询
	var account models.Account
	err := s.db.WithContext(ctx).Select("balance").First(&account, accountID).Error
	if err != nil {
		return 0, err
	}

	// 缓存结果
	s.cache.Set(cacheKey, account.Balance, 5*time.Minute)

	return account.Balance, nil
}

// GetTransactionStatsOptimized 优化的交易统计查询
func (s *OptimizationService) GetTransactionStatsOptimized(ctx context.Context, accountID uint, period string) (*TransactionStats, error) {
	timer := monitoring.NewTimer("db_query", map[string]string{"operation": "transaction_stats"})
	defer timer.Stop()

	// 尝试从缓存获取
	cacheKey := cache.CacheKey{}.TransactionStats(accountID, period)
	if cachedStats, exists := s.cache.Get(cacheKey); exists {
		monitoring.RecordCacheHit()
		if stats, ok := cachedStats.(*TransactionStats); ok {
			return stats, nil
		}
	}
	monitoring.RecordCacheMiss()

	// 计算时间范围
	startTime, endTime := s.calculatePeriodRange(period)

	// 使用优化的查询
	var stats TransactionStats

	// 使用原生SQL进行聚合查询以提高性能
	query := `
		SELECT 
			COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
			COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense,
			COUNT(*) as transaction_count,
			COUNT(DISTINCT category) as category_count
		FROM transactions 
		WHERE account_id = ? AND date >= ? AND date <= ? AND deleted_at IS NULL
	`

	err := s.db.WithContext(ctx).Raw(query, accountID, startTime, endTime).Scan(&stats).Error
	if err != nil {
		return nil, err
	}

	stats.NetAmount = stats.TotalIncome - stats.TotalExpense
	stats.Period = period
	stats.StartDate = startTime
	stats.EndDate = endTime

	// 缓存结果
	cacheDuration := s.getCacheDuration(period)
	s.cache.Set(cacheKey, &stats, cacheDuration)

	return &stats, nil
}

// GetTopCategoriesOptimized 优化的热门分类查询
func (s *OptimizationService) GetTopCategoriesOptimized(ctx context.Context, accountID uint, limit int) ([]CategoryStats, error) {
	timer := monitoring.NewTimer("db_query", map[string]string{"operation": "top_categories"})
	defer timer.Stop()

	// 使用索引优化的查询
	var categories []CategoryStats

	query := `
		SELECT 
			category,
			SUM(amount) as total_amount,
			COUNT(*) as transaction_count,
			AVG(amount) as avg_amount
		FROM transactions 
		WHERE account_id = ? AND deleted_at IS NULL
		GROUP BY category 
		ORDER BY total_amount DESC 
		LIMIT ?
	`

	err := s.db.WithContext(ctx).Raw(query, accountID, limit).Scan(&categories).Error
	if err != nil {
		return nil, err
	}

	return categories, nil
}

// GetMonthlyTrendsOptimized 优化的月度趋势查询
func (s *OptimizationService) GetMonthlyTrendsOptimized(ctx context.Context, accountID uint, months int) ([]MonthlyTrend, error) {
	timer := monitoring.NewTimer("db_query", map[string]string{"operation": "monthly_trends"})
	defer timer.Stop()

	// 使用表达式索引优化的查询
	var trends []MonthlyTrend

	query := `
		SELECT 
			DATE_TRUNC('month', date) as month,
			SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
			SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense,
			COUNT(*) as transaction_count
		FROM transactions 
		WHERE account_id = ? 
			AND date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '%d months')
			AND deleted_at IS NULL
		GROUP BY DATE_TRUNC('month', date)
		ORDER BY month DESC
	`

	err := s.db.WithContext(ctx).Raw(fmt.Sprintf(query, months), accountID).Scan(&trends).Error
	if err != nil {
		return nil, err
	}

	// 计算净额
	for i := range trends {
		trends[i].NetAmount = trends[i].Income - trends[i].Expense
	}

	return trends, nil
}

// BatchUpdateAccountBalances 批量更新账户余额
func (s *OptimizationService) BatchUpdateAccountBalances(ctx context.Context, updates []AccountBalanceUpdate) error {
	timer := monitoring.NewTimer("db_query", map[string]string{"operation": "batch_balance_update"})
	defer timer.Stop()

	// 使用事务进行批量更新
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for _, update := range updates {
			err := tx.Model(&models.Account{}).
				Where("id = ?", update.AccountID).
				Update("balance", update.NewBalance).Error
			if err != nil {
				return err
			}

			// 清除缓存
			cacheKey := cache.CacheKey{}.AccountBalance(update.AccountID)
			s.cache.Delete(cacheKey)
		}
		return nil
	})
}

// OptimizeDatabase 数据库优化操作
func (s *OptimizationService) OptimizeDatabase(ctx context.Context) error {
	s.logger.Info("Starting database optimization")

	// 1. 更新表统计信息
	if err := s.updateTableStatistics(ctx); err != nil {
		s.logger.Error("Failed to update table statistics", map[string]interface{}{
			"error": err.Error(),
		})
		return err
	}

	// 2. 重建索引
	if err := s.reindexTables(ctx); err != nil {
		s.logger.Error("Failed to reindex tables", map[string]interface{}{
			"error": err.Error(),
		})
		return err
	}

	// 3. 清理过期数据
	if err := s.cleanupExpiredData(ctx); err != nil {
		s.logger.Error("Failed to cleanup expired data", map[string]interface{}{
			"error": err.Error(),
		})
		return err
	}

	s.logger.Info("Database optimization completed")
	return nil
}

// updateTableStatistics 更新表统计信息
func (s *OptimizationService) updateTableStatistics(ctx context.Context) error {
	tables := []string{"accounts", "transactions", "exchange_rates", "users"}

	for _, table := range tables {
		err := s.db.WithContext(ctx).Exec(fmt.Sprintf("ANALYZE %s", table)).Error
		if err != nil {
			return fmt.Errorf("failed to analyze table %s: %w", table, err)
		}
	}

	return nil
}

// reindexTables 重建索引
func (s *OptimizationService) reindexTables(ctx context.Context) error {
	// 重建关键索引
	indexes := []string{
		"idx_transactions_account_date",
		"idx_transactions_category_date",
		"idx_exchange_rates_currencies_date",
	}

	for _, index := range indexes {
		err := s.db.WithContext(ctx).Exec(fmt.Sprintf("REINDEX INDEX %s", index)).Error
		if err != nil {
			s.logger.Warn("Failed to reindex", map[string]interface{}{
				"index": index,
				"error": err.Error(),
			})
		}
	}

	return nil
}

// cleanupExpiredData 清理过期数据
func (s *OptimizationService) cleanupExpiredData(ctx context.Context) error {
	// 清理30天前的软删除记录
	cutoffDate := time.Now().AddDate(0, 0, -30)

	// 清理交易记录
	err := s.db.WithContext(ctx).Unscoped().
		Where("deleted_at IS NOT NULL AND deleted_at < ?", cutoffDate).
		Delete(&models.Transaction{}).Error
	if err != nil {
		return fmt.Errorf("failed to cleanup transactions: %w", err)
	}

	// 清理账户记录
	err = s.db.WithContext(ctx).Unscoped().
		Where("deleted_at IS NOT NULL AND deleted_at < ?", cutoffDate).
		Delete(&models.Account{}).Error
	if err != nil {
		return fmt.Errorf("failed to cleanup accounts: %w", err)
	}

	// 清理旧的汇率数据（保留1年）
	oldRateDate := time.Now().AddDate(-1, 0, 0)
	err = s.db.WithContext(ctx).
		Where("date < ?", oldRateDate).
		Delete(&models.ExchangeRate{}).Error
	if err != nil {
		return fmt.Errorf("failed to cleanup exchange rates: %w", err)
	}

	return nil
}

// calculatePeriodRange 计算时间范围
func (s *OptimizationService) calculatePeriodRange(period string) (time.Time, time.Time) {
	now := time.Now()

	switch period {
	case "today":
		start := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
		return start, start.AddDate(0, 0, 1).Add(-time.Nanosecond)
	case "week":
		start := now.AddDate(0, 0, -7)
		return start, now
	case "month":
		start := now.AddDate(0, -1, 0)
		return start, now
	case "year":
		start := now.AddDate(-1, 0, 0)
		return start, now
	default:
		start := now.AddDate(0, -1, 0)
		return start, now
	}
}

// getCacheDuration 获取缓存持续时间
func (s *OptimizationService) getCacheDuration(period string) time.Duration {
	switch period {
	case "today":
		return 5 * time.Minute
	case "week":
		return 15 * time.Minute
	case "month":
		return 30 * time.Minute
	case "year":
		return 1 * time.Hour
	default:
		return 15 * time.Minute
	}
}

// 数据结构定义
type TransactionStats struct {
	TotalIncome      float64   `json:"total_income"`
	TotalExpense     float64   `json:"total_expense"`
	NetAmount        float64   `json:"net_amount"`
	TransactionCount int       `json:"transaction_count"`
	CategoryCount    int       `json:"category_count"`
	Period           string    `json:"period"`
	StartDate        time.Time `json:"start_date"`
	EndDate          time.Time `json:"end_date"`
}

type CategoryStats struct {
	Category         string  `json:"category"`
	TotalAmount      float64 `json:"total_amount"`
	TransactionCount int     `json:"transaction_count"`
	AvgAmount        float64 `json:"avg_amount"`
}

type MonthlyTrend struct {
	Month            time.Time `json:"month"`
	Income           float64   `json:"income"`
	Expense          float64   `json:"expense"`
	NetAmount        float64   `json:"net_amount"`
	TransactionCount int       `json:"transaction_count"`
}

type AccountBalanceUpdate struct {
	AccountID  uint    `json:"account_id"`
	NewBalance float64 `json:"new_balance"`
}
