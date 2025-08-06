package main

import (
	"multi-currency-accounting/internal/cache"
	"multi-currency-accounting/internal/config"
	"multi-currency-accounting/internal/database"
	"multi-currency-accounting/internal/monitoring"
	"multi-currency-accounting/internal/router"
	"multi-currency-accounting/internal/utils"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Initialize logging system
	logConfig := &utils.LogConfig{
		Level:      utils.LogLevel(cfg.LogLevel),
		Format:     cfg.LogFormat,
		Output:     cfg.LogOutput,
		FilePath:   cfg.LogFilePath,
		MaxSize:    cfg.LogMaxSize,
		MaxBackups: cfg.LogMaxBackups,
		MaxAge:     cfg.LogMaxAge,
		Compress:   cfg.LogCompress,
	}
	utils.InitLogger(logConfig)
	logger := utils.GetLogger()

	logger.Info("Application starting", map[string]interface{}{
		"version": "1.0.0",
		"config":  cfg,
	})

	// Initialize cache system
	cache.InitCacheManager(logger)
	logger.Info("Cache system initialized")

	// Initialize performance monitoring
	monitoring.InitPerformanceMonitor(logger)
	logger.Info("Performance monitoring initialized")

	// Initialize database
	db, err := database.Initialize(cfg.DatabaseURL)
	if err != nil {
		logger.Fatal("Failed to initialize database", map[string]interface{}{
			"error":        err.Error(),
			"database_url": cfg.DatabaseURL,
		})
	}
	logger.Info("Database initialized successfully")

	// Run database migrations
	if err := database.Migrate(db); err != nil {
		logger.Fatal("Failed to run migrations", map[string]interface{}{
			"error": err.Error(),
		})
	}
	logger.Info("Database migrations completed successfully")

	// Insert seed data
	if err := database.SeedData(db); err != nil {
		logger.Fatal("Failed to seed data", map[string]interface{}{
			"error": err.Error(),
		})
	}
	logger.Info("Seed data inserted successfully")

	// Initialize router
	r := router.Setup(db, logger)

	// Start server
	logger.Info("Server starting", map[string]interface{}{
		"port": cfg.Port,
	})
	if err := r.Run(":" + cfg.Port); err != nil {
		logger.Fatal("Failed to start server", map[string]interface{}{
			"error": err.Error(),
			"port":  cfg.Port,
		})
	}
}
