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
	// 加载配置
	cfg := config.Load()

	// 初始化日志系统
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

	// 初始化缓存系统
	cache.InitCacheManager(logger)
	logger.Info("Cache system initialized")

	// 初始化性能监控
	monitoring.InitPerformanceMonitor(logger)
	logger.Info("Performance monitoring initialized")

	// 初始化数据库
	db, err := database.Initialize(cfg.DatabaseURL)
	if err != nil {
		logger.Fatal("Failed to initialize database", map[string]interface{}{
			"error":        err.Error(),
			"database_url": cfg.DatabaseURL,
		})
	}
	logger.Info("Database initialized successfully")

	// 运行数据库迁移
	if err := database.Migrate(db); err != nil {
		logger.Fatal("Failed to run migrations", map[string]interface{}{
			"error": err.Error(),
		})
	}
	logger.Info("Database migrations completed successfully")

	// 插入种子数据
	if err := database.SeedData(db); err != nil {
		logger.Fatal("Failed to seed data", map[string]interface{}{
			"error": err.Error(),
		})
	}
	logger.Info("Seed data inserted successfully")

	// 初始化路由
	r := router.Setup(db, logger)

	// 启动服务器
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
