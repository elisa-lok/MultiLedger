package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"

	"multi-currency-accounting/internal/utils"
)

// CacheItem 缓存项
type CacheItem struct {
	Value      interface{}
	Expiration time.Time
	CreatedAt  time.Time
}

// IsExpired 检查是否过期
func (item *CacheItem) IsExpired() bool {
	return time.Now().After(item.Expiration)
}

// Cache 缓存接口
type Cache interface {
	Get(key string) (interface{}, bool)
	Set(key string, value interface{}, duration time.Duration)
	Delete(key string)
	Clear()
	Keys() []string
	Stats() CacheStats
}

// CacheStats 缓存统计
type CacheStats struct {
	Hits        int64   `json:"hits"`
	Misses      int64   `json:"misses"`
	Sets        int64   `json:"sets"`
	Deletes     int64   `json:"deletes"`
	Evictions   int64   `json:"evictions"`
	Size        int     `json:"size"`
	MaxSize     int     `json:"max_size"`
	HitRate     float64 `json:"hit_rate"`
	MemoryUsage int64   `json:"memory_usage"`
}

// MemoryCache 内存缓存实现
type MemoryCache struct {
	items   map[string]*CacheItem
	mutex   sync.RWMutex
	maxSize int
	stats   CacheStats
	logger  utils.Logger
}

// NewMemoryCache 创建内存缓存
func NewMemoryCache(maxSize int, logger utils.Logger) *MemoryCache {
	cache := &MemoryCache{
		items:   make(map[string]*CacheItem),
		maxSize: maxSize,
		logger:  logger,
	}
	cache.stats.MaxSize = maxSize

	// 启动清理goroutine
	go cache.cleanup()

	return cache
}

// Get 获取缓存值
func (c *MemoryCache) Get(key string) (interface{}, bool) {
	c.mutex.RLock()
	defer c.mutex.RUnlock()

	item, exists := c.items[key]
	if !exists {
		c.stats.Misses++
		return nil, false
	}

	if item.IsExpired() {
		c.mutex.RUnlock()
		c.mutex.Lock()
		delete(c.items, key)
		c.stats.Evictions++
		c.mutex.Unlock()
		c.mutex.RLock()
		c.stats.Misses++
		return nil, false
	}

	c.stats.Hits++
	return item.Value, true
}

// Set 设置缓存值
func (c *MemoryCache) Set(key string, value interface{}, duration time.Duration) {
	c.mutex.Lock()
	defer c.mutex.Unlock()

	// 如果缓存已满，删除最旧的项
	if len(c.items) >= c.maxSize {
		c.evictOldest()
	}

	c.items[key] = &CacheItem{
		Value:      value,
		Expiration: time.Now().Add(duration),
		CreatedAt:  time.Now(),
	}

	c.stats.Sets++
	c.stats.Size = len(c.items)
}

// Delete 删除缓存项
func (c *MemoryCache) Delete(key string) {
	c.mutex.Lock()
	defer c.mutex.Unlock()

	if _, exists := c.items[key]; exists {
		delete(c.items, key)
		c.stats.Deletes++
		c.stats.Size = len(c.items)
	}
}

// Clear 清空缓存
func (c *MemoryCache) Clear() {
	c.mutex.Lock()
	defer c.mutex.Unlock()

	c.items = make(map[string]*CacheItem)
	c.stats.Size = 0
}

// Keys 获取所有键
func (c *MemoryCache) Keys() []string {
	c.mutex.RLock()
	defer c.mutex.RUnlock()

	keys := make([]string, 0, len(c.items))
	for key := range c.items {
		keys = append(keys, key)
	}
	return keys
}

// Stats 获取缓存统计
func (c *MemoryCache) Stats() CacheStats {
	c.mutex.RLock()
	defer c.mutex.RUnlock()

	stats := c.stats
	stats.Size = len(c.items)

	total := stats.Hits + stats.Misses
	if total > 0 {
		stats.HitRate = float64(stats.Hits) / float64(total)
	}

	return stats
}

// evictOldest 删除最旧的项
func (c *MemoryCache) evictOldest() {
	var oldestKey string
	var oldestTime time.Time

	for key, item := range c.items {
		if oldestKey == "" || item.CreatedAt.Before(oldestTime) {
			oldestKey = key
			oldestTime = item.CreatedAt
		}
	}

	if oldestKey != "" {
		delete(c.items, oldestKey)
		c.stats.Evictions++
	}
}

// cleanup 定期清理过期项
func (c *MemoryCache) cleanup() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()

	for range ticker.C {
		c.mutex.Lock()
		for key, item := range c.items {
			if item.IsExpired() {
				delete(c.items, key)
				c.stats.Evictions++
			}
		}
		c.stats.Size = len(c.items)
		c.mutex.Unlock()
	}
}

// CacheManager 缓存管理器
type CacheManager struct {
	caches map[string]Cache
	mutex  sync.RWMutex
	logger utils.Logger
}

// NewCacheManager 创建缓存管理器
func NewCacheManager(logger utils.Logger) *CacheManager {
	return &CacheManager{
		caches: make(map[string]Cache),
		logger: logger,
	}
}

// GetCache 获取缓存实例
func (cm *CacheManager) GetCache(name string) Cache {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	return cm.caches[name]
}

// CreateCache 创建缓存实例
func (cm *CacheManager) CreateCache(name string, maxSize int) Cache {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	cache := NewMemoryCache(maxSize, cm.logger)
	cm.caches[name] = cache

	cm.logger.Info("Cache created", map[string]interface{}{
		"name":     name,
		"max_size": maxSize,
	})

	return cache
}

// DeleteCache 删除缓存实例
func (cm *CacheManager) DeleteCache(name string) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	if cache, exists := cm.caches[name]; exists {
		cache.Clear()
		delete(cm.caches, name)

		cm.logger.Info("Cache deleted", map[string]interface{}{
			"name": name,
		})
	}
}

// GetAllStats 获取所有缓存统计
func (cm *CacheManager) GetAllStats() map[string]CacheStats {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	stats := make(map[string]CacheStats)
	for name, cache := range cm.caches {
		stats[name] = cache.Stats()
	}

	return stats
}

// 全局缓存管理器实例
var globalCacheManager *CacheManager

// InitCacheManager 初始化全局缓存管理器
func InitCacheManager(logger utils.Logger) {
	globalCacheManager = NewCacheManager(logger)

	// 创建默认缓存
	globalCacheManager.CreateCache("exchange_rates", 1000)
	globalCacheManager.CreateCache("account_balances", 500)
	globalCacheManager.CreateCache("transaction_stats", 200)
	globalCacheManager.CreateCache("user_sessions", 1000)
}

// GetCacheManager 获取全局缓存管理器
func GetCacheManager() *CacheManager {
	return globalCacheManager
}

// 便捷函数
func GetExchangeRateCache() Cache {
	return globalCacheManager.GetCache("exchange_rates")
}

func GetAccountBalanceCache() Cache {
	return globalCacheManager.GetCache("account_balances")
}

func GetTransactionStatsCache() Cache {
	return globalCacheManager.GetCache("transaction_stats")
}

func GetUserSessionCache() Cache {
	return globalCacheManager.GetCache("user_sessions")
}

// CacheKey 缓存键生成器
type CacheKey struct{}

// ExchangeRate 汇率缓存键
func (CacheKey) ExchangeRate(from, to string, date time.Time) string {
	return fmt.Sprintf("exchange_rate:%s:%s:%s", from, to, date.Format("2006-01-02"))
}

// AccountBalance 账户余额缓存键
func (CacheKey) AccountBalance(accountID uint) string {
	return fmt.Sprintf("account_balance:%d", accountID)
}

// TransactionStats 交易统计缓存键
func (CacheKey) TransactionStats(accountID uint, period string) string {
	return fmt.Sprintf("transaction_stats:%d:%s", accountID, period)
}

// UserSession 用户会话缓存键
func (CacheKey) UserSession(userID uint) string {
	return fmt.Sprintf("user_session:%d", userID)
}

// CacheMiddleware 缓存中间件
func CacheMiddleware(cache Cache, keyFunc func(c context.Context) string, duration time.Duration) func(next func(context.Context) (interface{}, error)) func(context.Context) (interface{}, error) {
	return func(next func(context.Context) (interface{}, error)) func(context.Context) (interface{}, error) {
		return func(ctx context.Context) (interface{}, error) {
			key := keyFunc(ctx)

			// 尝试从缓存获取
			if value, exists := cache.Get(key); exists {
				return value, nil
			}

			// 执行原函数
			result, err := next(ctx)
			if err != nil {
				return nil, err
			}

			// 存入缓存
			cache.Set(key, result, duration)

			return result, nil
		}
	}
}

// WithCache 缓存装饰器
func WithCache[T any](cache Cache, key string, duration time.Duration, fn func() (T, error)) (T, error) {
	var zero T

	// 尝试从缓存获取
	if value, exists := cache.Get(key); exists {
		if result, ok := value.(T); ok {
			return result, nil
		}
	}

	// 执行原函数
	result, err := fn()
	if err != nil {
		return zero, err
	}

	// 存入缓存
	cache.Set(key, result, duration)

	return result, nil
}

// CacheableResult 可缓存结果
type CacheableResult struct {
	Data      interface{}   `json:"data"`
	Timestamp time.Time     `json:"timestamp"`
	TTL       time.Duration `json:"ttl"`
}

// IsValid 检查结果是否有效
func (cr *CacheableResult) IsValid() bool {
	return time.Since(cr.Timestamp) < cr.TTL
}

// MarshalJSON 自定义JSON序列化
func (cr *CacheableResult) MarshalJSON() ([]byte, error) {
	return json.Marshal(map[string]interface{}{
		"data":      cr.Data,
		"timestamp": cr.Timestamp,
		"ttl":       cr.TTL.String(),
	})
}

// UnmarshalJSON 自定义JSON反序列化
func (cr *CacheableResult) UnmarshalJSON(data []byte) error {
	var temp struct {
		Data      interface{} `json:"data"`
		Timestamp time.Time   `json:"timestamp"`
		TTL       string      `json:"ttl"`
	}

	if err := json.Unmarshal(data, &temp); err != nil {
		return err
	}

	ttl, err := time.ParseDuration(temp.TTL)
	if err != nil {
		return err
	}

	cr.Data = temp.Data
	cr.Timestamp = temp.Timestamp
	cr.TTL = ttl

	return nil
}
