package router

import (
	"multi-currency-accounting/internal/handlers"
	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/routes"
	"multi-currency-accounting/internal/services"
	"multi-currency-accounting/internal/utils"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func Setup(db *gorm.DB, logger utils.Logger) *gin.Engine {
	r := gin.Default()

	// 中间件
	r.Use(middleware.CORS())
	r.Use(utils.RequestIDMiddleware())
	r.Use(utils.LoggerMiddleware(logger))
	r.Use(utils.RecoveryMiddleware(logger))
	r.Use(utils.ErrorHandlerMiddleware(logger))

	// 健康检查
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// 调试路由 - 列出所有路由
	r.GET("/debug/routes", func(c *gin.Context) {
		routes := r.Routes()
		c.JSON(200, gin.H{"routes": routes})
	})

	// 初始化认证服务和路由
	jwtManager := utils.NewJWTManager("your-secret-key", 24*time.Hour) // TODO: 从配置中获取密钥
	cryptoManager := utils.NewCryptoManager("your-crypto-key")         // TODO: 从配置中获取密钥
	authService := services.NewAuthService(db, jwtManager, cryptoManager)
	routes.SetupAuthRoutes(r, authService)

	// 初始化服务
	accountService := services.NewAccountService(db)
	transactionService := services.NewTransactionService(db)
	categoryService := services.NewCategoryService(db)
	memberService := services.NewMemberService(db)

	// API路由组
	api := r.Group("/api")
	{
		// 账户相关路由
		accounts := api.Group("/accounts")
		accounts.Use(middleware.AuthMiddleware(authService))
		{
			accountHandler := handlers.NewAccountHandler(accountService)
			accounts.GET("", accountHandler.GetAccounts)
			accounts.POST("", accountHandler.CreateAccount)
			accounts.GET("/summary", accountHandler.GetAccountSummary)
			accounts.GET("/:id", accountHandler.GetAccount)
			accounts.PUT("/:id", accountHandler.UpdateAccount)
			accounts.DELETE("/:id", accountHandler.DeleteAccount)
			accounts.GET("/:id/balance", accountHandler.GetAccountBalance)
			accounts.PUT("/:id/balance", accountHandler.UpdateAccountBalance)
			accounts.POST("/transfer", accountHandler.Transfer)
		}

		// 交易相关路由
		transactions := api.Group("/transactions")
		transactions.Use(middleware.AuthMiddleware(authService))
		{
			transactionHandler := handlers.NewTransactionHandler(transactionService)
			transactions.GET("/search", transactionHandler.SearchTransactions)
			transactions.POST("", transactionHandler.CreateTransaction)
			transactions.GET("/:id", transactionHandler.GetTransaction)
			transactions.PUT("/:id", transactionHandler.UpdateTransaction)
			transactions.DELETE("/:id", transactionHandler.DeleteTransaction)
			transactions.POST("/transfer", transactionHandler.Transfer)
			transactions.POST("/refund", transactionHandler.Refund)
		}

		// 分类相关路由
		categories := api.Group("/categories")
		{
			categoryHandler := handlers.NewCategoryHandler(categoryService)
			categories.GET("", categoryHandler.GetCategories)
			categories.POST("", categoryHandler.CreateCategory)
			categories.GET("/:id", categoryHandler.GetCategory)
			categories.PUT("/:id", categoryHandler.UpdateCategory)
			categories.DELETE("/:id", categoryHandler.DeleteCategory)
		}

		// 成员相关路由
		members := api.Group("/members")
		members.Use(middleware.AuthMiddleware(authService))
		{
			memberHandler := handlers.NewMemberHandler(memberService)
			members.GET("", memberHandler.GetMembers)
			members.POST("", memberHandler.CreateMember)
			members.GET("/:id", memberHandler.GetMember)
			members.PUT("/:id", memberHandler.UpdateMember)
			members.DELETE("/:id", memberHandler.DeleteMember)
		}

		// 汇率相关路由
		exchangeRates := api.Group("/exchange-rates")
		{
			exchangeRateHandler := handlers.NewExchangeRateHandler(db)
			exchangeRates.GET("", exchangeRateHandler.GetExchangeRates)
			exchangeRates.GET("/single", exchangeRateHandler.GetSingleRate)
			exchangeRates.GET("/history", exchangeRateHandler.GetHistoricalRates)
			exchangeRates.GET("/at-date", exchangeRateHandler.GetRateAtDate)
			exchangeRates.GET("/statistics", exchangeRateHandler.GetRateStatistics)
			exchangeRates.GET("/currencies", exchangeRateHandler.GetSupportedCurrencies)
			exchangeRates.POST("/update", exchangeRateHandler.UpdateRates)
			exchangeRates.POST("/batch-update", exchangeRateHandler.BatchUpdateRates)
			exchangeRates.POST("/convert", exchangeRateHandler.ConvertCurrency)
			exchangeRates.DELETE("/cache", exchangeRateHandler.ClearCache)
			exchangeRates.GET("/cache/stats", exchangeRateHandler.GetCacheStats)
			exchangeRates.DELETE("/cleanup", exchangeRateHandler.CleanupOldRates)
		}

		// 统计相关路由
		statistics := api.Group("/statistics")
		{
			statisticsHandler := handlers.NewStatisticsHandler(db)
			statistics.GET("/overview", statisticsHandler.GetOverview)
			statistics.GET("/trends", statisticsHandler.GetTrends)
			statistics.GET("/categories", statisticsHandler.GetCategoryStats)
			statistics.GET("/currencies", statisticsHandler.GetCurrencyStats)
		}

		// 错误处理和日志相关路由
		errors := api.Group("/errors")
		{
			errorHandler := handlers.NewErrorHandler(logger)
			errors.POST("/report", errorHandler.ReportError)
			errors.GET("/stats", errorHandler.GetErrorStats)
		}

		// 日志相关路由
		logs := api.Group("/logs")
		{
			errorHandler := handlers.NewErrorHandler(logger)
			logs.POST("", errorHandler.ReceiveLogs)
		}

		// 系统健康检查
		system := api.Group("/system")
		{
			errorHandler := handlers.NewErrorHandler(logger)
			system.GET("/health", errorHandler.HealthCheck)
		}

		// 监控相关路由
		monitoring := api.Group("/monitoring")
		{
			monitoringHandler := handlers.NewMonitoringHandler(logger)
			monitoring.GET("/metrics", monitoringHandler.GetMetrics)
			monitoring.GET("/cache/stats", monitoringHandler.GetCacheStats)
			monitoring.DELETE("/cache/:name", monitoringHandler.ClearCache)
			monitoring.GET("/system", monitoringHandler.GetSystemInfo)
		}
	}

	return r
}
