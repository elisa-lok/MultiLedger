package handlers

import (
	"multi-currency-accounting/internal/services"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ExchangeRateHandler struct {
	exchangeRateService *services.ExchangeRateService
}

func NewExchangeRateHandler(db *gorm.DB) *ExchangeRateHandler {
	// 从环境变量或配置获取API密钥
	apiKeys := map[string]string{
		"exchange_rate_api": "", // 可以从配置文件或环境变量获取
		"fixer_io":          "", // 可以从配置文件或环境变量获取
	}

	return &ExchangeRateHandler{
		exchangeRateService: services.NewExchangeRateService(db, apiKeys),
	}
}

// GetExchangeRatesRequest 获取汇率请求
type GetExchangeRatesRequest struct {
	BaseCurrency     string   `json:"base_currency" form:"base_currency"`
	TargetCurrencies []string `json:"target_currencies" form:"target_currencies"`
}

// GetExchangeRates 获取汇率
func (h *ExchangeRateHandler) GetExchangeRates(c *gin.Context) {
	baseCurrency := c.DefaultQuery("base_currency", "USD")
	targetCurrenciesStr := c.Query("target_currencies")

	var targetCurrencies []string
	if targetCurrenciesStr != "" {
		targetCurrencies = strings.Split(targetCurrenciesStr, ",")
		// 清理空格
		for i, currency := range targetCurrencies {
			targetCurrencies[i] = strings.TrimSpace(currency)
		}
	} else {
		// 默认货币列表
		targetCurrencies = []string{"CNY", "EUR", "GBP", "JPY", "HKD", "NZD"}
	}

	rates, err := h.exchangeRateService.GetMultipleRates(baseCurrency, targetCurrencies)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取汇率失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"base_currency": baseCurrency,
			"rates":         rates,
			"timestamp":     "now", // 可以添加实际时间戳
		},
		"message": "获取汇率成功",
	})
}

// GetSingleRate 获取单个汇率
func (h *ExchangeRateHandler) GetSingleRate(c *gin.Context) {
	baseCurrency := c.Query("base")
	targetCurrency := c.Query("target")

	if baseCurrency == "" || targetCurrency == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "base和target参数不能为空",
		})
		return
	}

	rate, err := h.exchangeRateService.GetExchangeRate(baseCurrency, targetCurrency)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取汇率失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"base_currency":   baseCurrency,
			"target_currency": targetCurrency,
			"rate":            rate,
		},
		"message": "获取汇率成功",
	})
}

// GetHistoricalRates 获取历史汇率
func (h *ExchangeRateHandler) GetHistoricalRates(c *gin.Context) {
	baseCurrency := c.DefaultQuery("base_currency", "USD")
	targetCurrency := c.DefaultQuery("target_currency", "CNY")

	// 解析日期参数
	var startDate, endDate time.Time
	var err error

	if start := c.Query("start_date"); start != "" {
		startDate, err = time.Parse("2006-01-02", start)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "开始日期格式错误，请使用 YYYY-MM-DD 格式",
			})
			return
		}
	}

	if end := c.Query("end_date"); end != "" {
		endDate, err = time.Parse("2006-01-02", end)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{
				"error": "结束日期格式错误，请使用 YYYY-MM-DD 格式",
			})
			return
		}
	}

	// 如果没有指定日期范围，默认获取最近30天的数据
	if startDate.IsZero() && endDate.IsZero() {
		endDate = time.Now()
		startDate = endDate.AddDate(0, 0, -30)
	}

	rates, err := h.exchangeRateService.GetHistoricalRates(baseCurrency, targetCurrency, startDate, endDate)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取历史汇率失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"base_currency":    baseCurrency,
			"target_currency":  targetCurrency,
			"start_date":       startDate.Format("2006-01-02"),
			"end_date":         endDate.Format("2006-01-02"),
			"historical_rates": rates,
			"count":            len(rates),
		},
		"message": "获取历史汇率成功",
	})
}

// UpdateRates 更新汇率
func (h *ExchangeRateHandler) UpdateRates(c *gin.Context) {
	baseCurrency := c.DefaultQuery("base_currency", "USD")

	err := h.exchangeRateService.UpdateAllRates(baseCurrency)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "更新汇率失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "汇率更新成功",
	})
}

// ClearCache 清除汇率缓存
func (h *ExchangeRateHandler) ClearCache(c *gin.Context) {
	h.exchangeRateService.ClearCache()

	c.JSON(http.StatusOK, gin.H{
		"message": "汇率缓存已清除",
	})
}

// GetCacheStats 获取缓存统计
func (h *ExchangeRateHandler) GetCacheStats(c *gin.Context) {
	stats := h.exchangeRateService.GetCacheStats()

	c.JSON(http.StatusOK, gin.H{
		"data":    stats,
		"message": "获取缓存统计成功",
	})
}

// ConvertCurrency 货币转换
func (h *ExchangeRateHandler) ConvertCurrency(c *gin.Context) {
	var req struct {
		Amount       float64 `json:"amount" binding:"required,gt=0"`
		FromCurrency string  `json:"from_currency" binding:"required,len=3"`
		ToCurrency   string  `json:"to_currency" binding:"required,len=3"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求参数无效",
			"details": err.Error(),
		})
		return
	}

	rate, err := h.exchangeRateService.GetExchangeRate(req.FromCurrency, req.ToCurrency)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取汇率失败",
			"details": err.Error(),
		})
		return
	}

	convertedAmount := req.Amount * rate

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"original_amount":  req.Amount,
			"from_currency":    req.FromCurrency,
			"to_currency":      req.ToCurrency,
			"exchange_rate":    rate,
			"converted_amount": convertedAmount,
		},
		"message": "货币转换成功",
	})
}

// GetRateAtDate 获取指定日期的汇率
func (h *ExchangeRateHandler) GetRateAtDate(c *gin.Context) {
	baseCurrency := c.Query("base")
	targetCurrency := c.Query("target")
	dateStr := c.Query("date")

	if baseCurrency == "" || targetCurrency == "" || dateStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "base、target和date参数不能为空",
		})
		return
	}

	date, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "日期格式错误，请使用 YYYY-MM-DD 格式",
		})
		return
	}

	rate, err := h.exchangeRateService.GetRateAtDate(baseCurrency, targetCurrency, date)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取历史汇率失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"base_currency":   baseCurrency,
			"target_currency": targetCurrency,
			"date":            dateStr,
			"rate":            rate,
		},
		"message": "获取历史汇率成功",
	})
}

// GetRateStatistics 获取汇率统计
func (h *ExchangeRateHandler) GetRateStatistics(c *gin.Context) {
	baseCurrency := c.DefaultQuery("base_currency", "USD")
	targetCurrency := c.DefaultQuery("target_currency", "CNY")
	daysStr := c.DefaultQuery("days", "30")

	days := 30
	if d, err := strconv.Atoi(daysStr); err == nil && d > 0 {
		days = d
	}

	stats, err := h.exchangeRateService.GetRateStatistics(baseCurrency, targetCurrency, days)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取汇率统计失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":    stats,
		"message": "获取汇率统计成功",
	})
}

// GetSupportedCurrencies 获取支持的货币列表
func (h *ExchangeRateHandler) GetSupportedCurrencies(c *gin.Context) {
	currencies := h.exchangeRateService.GetSupportedCurrencies()

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"currencies": currencies,
			"count":      len(currencies),
		},
		"message": "获取支持货币列表成功",
	})
}

// BatchUpdateRates 批量更新汇率
func (h *ExchangeRateHandler) BatchUpdateRates(c *gin.Context) {
	var req struct {
		CurrencyPairs []services.CurrencyPair `json:"currency_pairs" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求参数无效",
			"details": err.Error(),
		})
		return
	}

	err := h.exchangeRateService.BatchUpdateRates(req.CurrencyPairs)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "批量更新汇率失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "批量更新汇率成功",
	})
}

// CleanupOldRates 清理旧汇率数据
func (h *ExchangeRateHandler) CleanupOldRates(c *gin.Context) {
	daysStr := c.DefaultQuery("keep_days", "90")

	keepDays := 90
	if d, err := strconv.Atoi(daysStr); err == nil && d > 0 {
		keepDays = d
	}

	err := h.exchangeRateService.CleanupOldRates(keepDays)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "清理旧汇率数据失败",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "清理旧汇率数据成功",
	})
}
