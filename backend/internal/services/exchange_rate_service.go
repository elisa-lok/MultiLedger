package services

import (
	"fmt"
	"strings"
	"time"

	"multi-currency-accounting/internal/models"

	"gorm.io/gorm"
)

// ExchangeRateService 汇率服务
type ExchangeRateService struct {
	db *gorm.DB
}

// NewExchangeRateService 创建汇率服务实例
func NewExchangeRateService(db *gorm.DB, apiKeys map[string]string) *ExchangeRateService {
	return &ExchangeRateService{db: db}
}

// 默认汇率（当外部API不可用时使用）
var defaultRates = map[string]float64{
	"USD_CNY": 7.2,
	"EUR_CNY": 7.8,
	"JPY_CNY": 0.048,
	"GBP_CNY": 9.1,
	"HKD_CNY": 0.92,
	"NZD_CNY": 4.3,
	"CNY_CNY": 1.0,
	"CNY_USD": 0.139,
	"CNY_EUR": 0.128,
	"CNY_JPY": 20.83,
	"CNY_GBP": 0.110,
	"CNY_HKD": 1.087,
	"CNY_NZD": 0.233,
}

// GetExchangeRates 获取汇率
func (s *ExchangeRateService) GetExchangeRates(base string, targets []string) (*models.ExchangeRatesResponse, error) {
	base = strings.ToUpper(base)

	// 如果没有指定目标货币，返回所有支持的货币
	if len(targets) == 0 {
		targets = []string{"CNY", "USD", "EUR", "JPY", "GBP", "HKD", "NZD"}
	}

	rates := make(map[string]float64)
	now := time.Now()

	for _, target := range targets {
		target = strings.ToUpper(target)
		if base == target {
			rates[fmt.Sprintf("%s_%s", base, target)] = 1.0
			continue
		}

		// 首先尝试从数据库获取最新汇率
		rate, err := s.getLatestRateFromDB(base, target)
		if err == nil && rate > 0 {
			rates[fmt.Sprintf("%s_%s", base, target)] = rate
			continue
		}

		// 如果数据库没有，尝试从默认汇率获取
		rateKey := fmt.Sprintf("%s_%s", base, target)
		if defaultRate, exists := defaultRates[rateKey]; exists {
			rates[rateKey] = defaultRate
			// 保存到数据库
			s.saveRateToDB(base, target, defaultRate, "default", now)
		} else {
			// 尝试反向汇率
			reverseKey := fmt.Sprintf("%s_%s", target, base)
			if reverseRate, exists := defaultRates[reverseKey]; exists && reverseRate > 0 {
				rates[rateKey] = 1.0 / reverseRate
				s.saveRateToDB(base, target, 1.0/reverseRate, "calculated", now)
			}
		}
	}

	return &models.ExchangeRatesResponse{
		Base:  base,
		Date:  now,
		Rates: rates,
	}, nil
}

// getLatestRateFromDB 从数据库获取最新汇率
func (s *ExchangeRateService) getLatestRateFromDB(from, to string) (float64, error) {
	var exchangeRate models.ExchangeRate

	// 查找最近24小时内的汇率
	yesterday := time.Now().Add(-24 * time.Hour)

	err := s.db.Where("from_currency = ? AND to_currency = ? AND date > ?", from, to, yesterday).
		Order("date DESC").
		First(&exchangeRate).Error

	if err != nil {
		return 0, err
	}

	return exchangeRate.Rate, nil
}

// saveRateToDB 保存汇率到数据库
func (s *ExchangeRateService) saveRateToDB(from, to string, rate float64, source string, date time.Time) error {
	exchangeRate := &models.ExchangeRate{
		FromCurrency: from,
		ToCurrency:   to,
		Rate:         rate,
		Date:         date,
		Source:       source,
	}

	return s.db.Create(exchangeRate).Error
}

// UpdateRatesFromAPI 从外部API更新汇率（可以定期调用）
func (s *ExchangeRateService) UpdateRatesFromAPI() error {
	// 这里可以集成真实的汇率API，比如 exchangerate-api.com
	// 目前使用默认汇率

	now := time.Now()

	for rateKey, rate := range defaultRates {
		parts := strings.Split(rateKey, "_")
		if len(parts) != 2 {
			continue
		}

		from, to := parts[0], parts[1]

		// 检查今天是否已经有汇率记录
		var count int64
		today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
		tomorrow := today.Add(24 * time.Hour)

		s.db.Model(&models.ExchangeRate{}).
			Where("from_currency = ? AND to_currency = ? AND date >= ? AND date < ?",
				from, to, today, tomorrow).
			Count(&count)

		if count == 0 {
			s.saveRateToDB(from, to, rate, "api", now)
		}
	}

	return nil
}

// ConvertAmount 转换金额
func (s *ExchangeRateService) ConvertAmount(amount float64, from, to string) (float64, error) {
	if from == to {
		return amount, nil
	}

	rates, err := s.GetExchangeRates(from, []string{to})
	if err != nil {
		return 0, err
	}

	rateKey := fmt.Sprintf("%s_%s", from, to)
	if rate, exists := rates.Rates[rateKey]; exists {
		return amount * rate, nil
	}

	return 0, fmt.Errorf("汇率不存在: %s -> %s", from, to)
}

// GetSupportedCurrencies 获取支持的货币列表
func (s *ExchangeRateService) GetSupportedCurrencies() []string {
	return []string{"CNY", "USD", "EUR", "JPY", "GBP", "HKD", "NZD"}
}

// GetMultipleRates 获取多个汇率
func (s *ExchangeRateService) GetMultipleRates(base string, targets []string) (map[string]float64, error) {
	rates, err := s.GetExchangeRates(base, targets)
	if err != nil {
		return nil, err
	}
	return rates.Rates, nil
}

// GetExchangeRate 获取单个汇率
func (s *ExchangeRateService) GetExchangeRate(from, to string) (float64, error) {
	rates, err := s.GetExchangeRates(from, []string{to})
	if err != nil {
		return 0, err
	}

	rateKey := fmt.Sprintf("%s_%s", from, to)
	if rate, exists := rates.Rates[rateKey]; exists {
		return rate, nil
	}

	return 0, fmt.Errorf("汇率不存在: %s -> %s", from, to)
}

// GetHistoricalRates 获取历史汇率
func (s *ExchangeRateService) GetHistoricalRates(from, to string, startDate, endDate time.Time) ([]models.ExchangeRate, error) {
	var rates []models.ExchangeRate

	err := s.db.Where("from_currency = ? AND to_currency = ? AND date >= ? AND date <= ?",
		from, to, startDate, endDate).
		Order("date ASC").
		Find(&rates).Error

	return rates, err
}

// UpdateAllRates 更新所有汇率
func (s *ExchangeRateService) UpdateAllRates(base string) error {
	return s.UpdateRatesFromAPI()
}

// ClearCache 清除缓存（目前没有实现缓存，所以是空操作）
func (s *ExchangeRateService) ClearCache() {
	// 目前没有实现缓存，所以是空操作
}

// GetCacheStats 获取缓存统计
func (s *ExchangeRateService) GetCacheStats() map[string]interface{} {
	return map[string]interface{}{
		"cache_enabled": false,
		"cache_size":    0,
		"hit_rate":      0.0,
	}
}

// GetRateAtDate 获取指定日期的汇率
func (s *ExchangeRateService) GetRateAtDate(from, to string, date time.Time) (float64, error) {
	var exchangeRate models.ExchangeRate

	// 查找指定日期的汇率，如果没有找到，查找最近的汇率
	err := s.db.Where("from_currency = ? AND to_currency = ? AND date <= ?", from, to, date).
		Order("date DESC").
		First(&exchangeRate).Error

	if err != nil {
		// 如果没有历史汇率，返回当前汇率
		return s.GetExchangeRate(from, to)
	}

	return exchangeRate.Rate, nil
}

// GetRateStatistics 获取汇率统计
func (s *ExchangeRateService) GetRateStatistics(from, to string, days int) (map[string]interface{}, error) {
	startDate := time.Now().AddDate(0, 0, -days)

	var rates []models.ExchangeRate
	err := s.db.Where("from_currency = ? AND to_currency = ? AND date >= ?",
		from, to, startDate).
		Order("date ASC").
		Find(&rates).Error

	if err != nil {
		return nil, err
	}

	if len(rates) == 0 {
		return map[string]interface{}{
			"count": 0,
			"min":   0,
			"max":   0,
			"avg":   0,
		}, nil
	}

	var min, max, sum float64
	min = rates[0].Rate
	max = rates[0].Rate

	for _, rate := range rates {
		if rate.Rate < min {
			min = rate.Rate
		}
		if rate.Rate > max {
			max = rate.Rate
		}
		sum += rate.Rate
	}

	avg := sum / float64(len(rates))

	return map[string]interface{}{
		"count": len(rates),
		"min":   min,
		"max":   max,
		"avg":   avg,
	}, nil
}

// CurrencyPair 货币对
type CurrencyPair struct {
	From string  `json:"from"`
	To   string  `json:"to"`
	Rate float64 `json:"rate"`
}

// BatchUpdateRates 批量更新汇率
func (s *ExchangeRateService) BatchUpdateRates(pairs []CurrencyPair) error {
	now := time.Now()

	for _, pair := range pairs {
		err := s.saveRateToDB(pair.From, pair.To, pair.Rate, "manual", now)
		if err != nil {
			return err
		}
	}

	return nil
}

// CleanupOldRates 清理旧汇率数据
func (s *ExchangeRateService) CleanupOldRates(keepDays int) error {
	cutoffDate := time.Now().AddDate(0, 0, -keepDays)

	return s.db.Where("date < ?", cutoffDate).Delete(&models.ExchangeRate{}).Error
}
