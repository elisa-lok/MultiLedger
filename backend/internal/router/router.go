package router

import (
	"multi-currency-accounting/internal/handlers"
	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/services"
	"multi-currency-accounting/internal/utils"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func Setup(db *gorm.DB, logger utils.Logger) *gin.Engine {
	r := gin.Default()

	// Middleware
	r.Use(middleware.CORS())
	r.Use(utils.RequestIDMiddleware())
	r.Use(utils.LoggerMiddleware(logger))
	r.Use(utils.RecoveryMiddleware(logger))
	r.Use(utils.ErrorHandlerMiddleware(logger))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// Debug route - list all routes
	r.GET("/debug/routes", func(c *gin.Context) {
		routes := r.Routes()
		c.JSON(200, gin.H{"routes": routes})
	})

	// Initialize authentication service and routes
	jwtManager := utils.NewJWTManager("your-secret-key", 24*time.Hour) // TODO: Get key from config
	cryptoManager := utils.NewCryptoManager("your-crypto-key")         // TODO: Get key from config
	authService := services.NewAuthService(db, jwtManager, cryptoManager)
	setupAuthRoutes(r, authService)

	// Initialize services
	accountService := services.NewAccountService(db)
	transactionService := services.NewTransactionService(db)
	categoryService := services.NewCategoryService(db)
	memberService := services.NewMemberService(db)

	// API route group
	api := r.Group("/api")
	{
		// Account related routes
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

		// Transaction related routes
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

		// Category related routes
		categories := api.Group("/categories")
		{
			categoryHandler := handlers.NewCategoryHandler(categoryService)
			categories.GET("", categoryHandler.GetCategories)
			categories.POST("", categoryHandler.CreateCategory)
			categories.GET("/:id", categoryHandler.GetCategory)
			categories.PUT("/:id", categoryHandler.UpdateCategory)
			categories.DELETE("/:id", categoryHandler.DeleteCategory)
		}

		// Member related routes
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

		// Exchange rate related routes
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

		// Statistics related routes
		statistics := api.Group("/statistics")
		{
			statisticsHandler := handlers.NewStatisticsHandler(db)
			statistics.GET("/overview", statisticsHandler.GetOverview)
			statistics.GET("/trends", statisticsHandler.GetTrends)
			statistics.GET("/categories", statisticsHandler.GetCategoryStats)
			statistics.GET("/currencies", statisticsHandler.GetCurrencyStats)
		}

		// Error handling and logging related routes
		errors := api.Group("/errors")
		{
			errorHandler := handlers.NewErrorHandler(logger)
			errors.POST("/report", errorHandler.ReportError)
			errors.GET("/stats", errorHandler.GetErrorStats)
		}

		// Logging related routes
		logs := api.Group("/logs")
		{
			errorHandler := handlers.NewErrorHandler(logger)
			logs.POST("", errorHandler.ReceiveLogs)
		}

		// System health check
		system := api.Group("/system")
		{
			errorHandler := handlers.NewErrorHandler(logger)
			system.GET("/health", errorHandler.HealthCheck)
		}

		// Monitoring related routes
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

// setupAuthRoutes sets up authentication routes
func setupAuthRoutes(router *gin.Engine, authService *services.AuthService) {
	authHandler := handlers.NewAuthHandler(authService)

	// Public routes (no authentication required)
	auth := router.Group("/api/auth")
	{
		// User registration and login
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)

		// Password reset
		auth.POST("/password/reset", authHandler.RequestPasswordReset)
		auth.POST("/password/reset/confirm", authHandler.ConfirmPasswordReset)

		// Email verification
		auth.GET("/email/verify/:token", authHandler.VerifyEmail)

		// Token refresh
		auth.POST("/refresh", authHandler.RefreshToken)
	}

	// Protected routes (authentication required)
	authProtected := router.Group("/api/auth")
	authProtected.Use(middleware.AuthMiddleware(authService))
	{
		// User profile
		authProtected.GET("/profile", authHandler.GetProfile)
		authProtected.PUT("/profile", authHandler.UpdateProfile)

		// Password change
		authProtected.POST("/password/change", authHandler.ChangePassword)

		// Logout
		authProtected.POST("/logout", authHandler.Logout)

		// Token verification
		authProtected.GET("/verify", authHandler.VerifyToken)
	}

	// Admin routes
	adminAuth := router.Group("/api/admin/auth")
	adminAuth.Use(middleware.AuthMiddleware(authService))
	adminAuth.Use(middleware.AdminMiddleware())
	{
		// User management
		adminAuth.GET("/users", authHandler.GetUsers)
		// TODO: Add more admin features
		// adminAuth.PUT("/users/:id", authHandler.UpdateUser)
		// adminAuth.DELETE("/users/:id", authHandler.DeleteUser)
		// adminAuth.POST("/users/:id/activate", authHandler.ActivateUser)
		// adminAuth.POST("/users/:id/deactivate", authHandler.DeactivateUser)
	}
}

// setupBackupRoutes sets up backup routes
func setupBackupRoutes(router *gin.Engine, backupService *services.BackupService, authService *services.AuthService) {
	backupHandler := handlers.NewBackupHandler(backupService)

	// Protected backup routes (authentication required)
	backup := router.Group("/api/backup")
	backup.Use(middleware.AuthMiddleware(authService))
	{
		// Create backup
		backup.POST("/create", backupHandler.CreateBackup)

		// Restore backup
		backup.POST("/restore", backupHandler.RestoreBackup)

		// Upload backup file
		backup.POST("/upload", backupHandler.UploadBackup)

		// Download backup file
		backup.GET("/download", backupHandler.DownloadBackup)

		// Get backup information
		backup.GET("/info", backupHandler.GetBackupInfo)

		// List backup files
		backup.GET("/list", backupHandler.ListBackups)

		// Delete backup file
		backup.DELETE("/:path", backupHandler.DeleteBackup)
	}

	// Admin backup routes
	adminBackup := router.Group("/api/admin/backup")
	adminBackup.Use(middleware.AuthMiddleware(authService))
	adminBackup.Use(middleware.AdminMiddleware())
	{
		// Admin can create system-wide backup
		adminBackup.POST("/system/create", backupHandler.CreateBackup)

		// Admin can restore system-wide backup
		adminBackup.POST("/system/restore", backupHandler.RestoreBackup)

		// Admin can view all backups
		adminBackup.GET("/system/list", backupHandler.ListBackups)
	}
}
