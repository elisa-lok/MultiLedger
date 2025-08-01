package handlers

import (
	"net/http"

	"multi-currency-accounting/internal/cache"
	"multi-currency-accounting/internal/monitoring"
	"multi-currency-accounting/internal/utils"

	"github.com/gin-gonic/gin"
)

// MonitoringHandler 监控处理器
type MonitoringHandler struct {
	logger utils.Logger
}

// NewMonitoringHandler 创建监控处理器
func NewMonitoringHandler(logger utils.Logger) *MonitoringHandler {
	return &MonitoringHandler{
		logger: logger,
	}
}

// GetMetrics 获取性能指标
func (h *MonitoringHandler) GetMetrics(c *gin.Context) {
	monitor := monitoring.GetPerformanceMonitor()
	if monitor == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"error": "Performance monitor not initialized",
		})
		return
	}

	metrics := monitor.GetMetrics()

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    metrics,
	})
}

// GetCacheStats 获取缓存统计
func (h *MonitoringHandler) GetCacheStats(c *gin.Context) {
	cacheManager := cache.GetCacheManager()
	if cacheManager == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"error": "Cache manager not initialized",
		})
		return
	}

	stats := cacheManager.GetAllStats()

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    stats,
	})
}

// ClearCache 清空指定缓存
func (h *MonitoringHandler) ClearCache(c *gin.Context) {
	cacheName := c.Param("name")
	if cacheName == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Cache name is required",
		})
		return
	}

	cacheManager := cache.GetCacheManager()
	if cacheManager == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"error": "Cache manager not initialized",
		})
		return
	}

	cacheInstance := cacheManager.GetCache(cacheName)
	if cacheInstance == nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Cache not found",
		})
		return
	}

	cacheInstance.Clear()

	userID, _ := c.Get("user_id")
	h.logger.Info("Cache cleared", map[string]interface{}{
		"cache_name": cacheName,
		"user_id":    userID,
	})

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Cache cleared successfully",
	})
}

// GetSystemInfo 获取系统信息
func (h *MonitoringHandler) GetSystemInfo(c *gin.Context) {
	info := map[string]interface{}{
		"version":     "1.0.0",
		"environment": "production", // 从配置获取
		"uptime":      "unknown",    // 可以添加启动时间跟踪
		"go_version":  "1.21",       // 从runtime获取
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data":    info,
	})
}
