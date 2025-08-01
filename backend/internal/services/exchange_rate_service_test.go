package services

import (
	"multi-currency-accounting/internal/models"
	"testing"
	"time"
)

func TestExchangeRateService_GetExchangeRate_SameCurrency(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewExchangeRateService(db, map[string]string{})

	rate, err := service.GetExchangeRate("USD", "USD")
	if err != nil {
		t.Errorf("GetExchangeRate() error = %v", err)
	}

	if rate != 1.0 {
		t.Errorf("GetExchangeRate() rate = %v, want 1.0", rate)
	}
}

func TestExchangeRateService_Cache(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewExchangeRateService(db, map[string]string{})

	// 测试缓存设置和获取
	cacheKey := "USD_CNY"
	service.setCache(cacheKey, 6.8, 1*time.Hour)

	rate, found := service.getFromCache(cacheKey)
	if !found {
		t.Error("Cache should contain the rate")
	}

	if rate != 6.8 {
		t.Errorf("Cached rate = %v, want 6.8", rate)
	}
}

func TestExchangeRateService_CacheExpiry(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewExchangeRateService(db, map[string]string{})

	// 设置一个很短的TTL
	cacheKey := "USD_CNY"
	service.setCache(cacheKey, 6.8, 1*time.Millisecond)

	// 等待缓存过期
	time.Sleep(2 * time.Millisecond)

	_, found := service.getFromCache(cacheKey)
	if found {
		t.Error("Cache should have expired")
	}
}

func TestExchangeRateService_SaveToDatabase(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewExchangeRateService(db, map[string]string{})

	err := service.saveToDatabase("USD", "CNY", 6.8, models.ExchangeRateSourceAPI)
	if err != nil {
		t.Errorf("saveToDatabase() error = %v", err)
	}

	// 验证数据已保存
	rate, err := service.getFromDatabase("USD", "CNY")
	if err != nil {
		t.Errorf("getFromDatabase() error = %v", err)
	}

	if rate != 6.8 {
		t.Errorf("Database rate = %v, want 6.8", rate)
	}
}

func TestExchangeRateService_GetMultipleRates(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewExchangeRateService(db, map[string]string{})

	// 预先保存一些汇率到数据库
	testRates := map[string]float64{
		"CNY": 6.8,
		"EUR": 0.85,
		"GBP": 0.75,
	}

	for currency, rate := range testRates {
		err := service.saveToDatabase("USD", currency, rate, models.ExchangeRateSourceAPI)
		if err != nil {
			t.Fatalf("Failed to save test rate: %v", err)
		}
	}

	// 获取多个汇率
	currencies := []string{"CNY", "EUR", "GBP"}
	rates, err := service.GetMultipleRates("USD", currencies)
	if err != nil {
		t.Errorf("GetMultipleRates() error = %v", err)
	}

	for _, currency := range currencies {
		if rate, exists := rates[currency]; exists {
			expected := testRates[currency]
			if rate != expected {
				t.Errorf("Rate for %s = %v, want %v", currency, rate, expected)
			}
		} else {
			t.Errorf("Missing rate for currency %s", currency)
		}
	}
}

func TestExchangeRateService_ClearCache(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	service := NewExchangeRateService(db, map[string]string{})

	// 添加一些缓存数据
	service.setCache("USD_CNY", 6.8, 1*time.Hour)
	service.setCache("USD_EUR", 0.85, 1*time.Hour)

	// 验证缓存存在
	stats := service.GetCacheStats()
	if stats["total_entries"].(int) != 2 {
		t.Errorf("Cache should have 2 entries, got %v", stats["total_entries"])
	}

	// 清除缓存
	service.ClearCache()

	// 验证缓存已清除
	stats = service.GetCacheStats()
	if stats["total_entries"].(int) != 0 {
		t.Errorf("Cache should be empty after clear, got %v", stats["total_entries"])
	}
}

func TestExchangeRateAPIProvider_GetProviderName(t *testing.T) {
	provider := &ExchangeRateAPIProvider{}
	name := provider.GetProviderName()

	expected := "ExchangeRate-API"
	if name != expected {
		t.Errorf("GetProviderName() = %v, want %v", name, expected)
	}
}

func TestFixerIOProvider_GetProviderName(t *testing.T) {
	provider := &FixerIOProvider{}
	name := provider.GetProviderName()

	expected := "Fixer.io"
	if name != expected {
		t.Errorf("GetProviderName() = %v, want %v", name, expected)
	}
}

func TestExchangeRateService_GetProviders(t *testing.T) {
	db := setupTestDB()
	if db == nil {
		t.Skip("Skipping test: PostgreSQL database not available")
	}

	// 测试没有API密钥的情况
	service := NewExchangeRateService(db, map[string]string{})
	providers := service.getProviders()

	if len(providers) == 0 {
		t.Error("Should have at least one provider (free version)")
	}

	// 测试有API密钥的情况
	apiKeys := map[string]string{
		"exchange_rate_api": "test-key-1",
		"fixer_io":          "test-key-2",
	}
	service = NewExchangeRateService(db, apiKeys)
	providers = service.getProviders()

	if len(providers) != 2 {
		t.Errorf("Should have 2 providers with API keys, got %d", len(providers))
	}
}

// 测试汇率模型的辅助方法
func TestExchangeRateModel_Methods(t *testing.T) {
	rate := &models.ExchangeRate{
		BaseCurrency:   "USD",
		TargetCurrency: "CNY",
		Rate:           6.8,
		Date:           time.Now(),
	}

	// 测试GetCurrencyPair
	pair := rate.GetCurrencyPair()
	expected := "USD/CNY"
	if pair != expected {
		t.Errorf("GetCurrencyPair() = %v, want %v", pair, expected)
	}

	// 测试GetInverseRate
	inverse := rate.GetInverseRate()
	expectedInverse := 1.0 / 6.8
	if inverse != expectedInverse {
		t.Errorf("GetInverseRate() = %v, want %v", inverse, expectedInverse)
	}

	// 测试Convert
	amount := 100.0
	converted := rate.Convert(amount)
	expectedConverted := amount * 6.8
	if converted != expectedConverted {
		t.Errorf("Convert() = %v, want %v", converted, expectedConverted)
	}

	// 测试IsExpired (新创建的汇率不应该过期)
	if rate.IsExpired() {
		t.Error("Newly created rate should not be expired")
	}

	// 测试过期的汇率
	oldRate := &models.ExchangeRate{
		Date: time.Now().Add(-25 * time.Hour), // 25小时前
	}
	if !oldRate.IsExpired() {
		t.Error("Old rate should be expired")
	}
}
