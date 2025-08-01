package database

import (
	"fmt"
	"log"
	"multi-currency-accounting/internal/models"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func Initialize(databaseURL string) (*gorm.DB, error) {
	// 配置GORM日志
	newLogger := logger.New(
		log.New(log.Writer(), "\r\n", log.LstdFlags),
		logger.Config{
			SlowThreshold:             time.Second,
			LogLevel:                  logger.Info,
			IgnoreRecordNotFoundError: true,
			Colorful:                  true,
		},
	)

	// 连接数据库
	db, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{
		Logger: newLogger,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	// 配置连接池
	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get database instance: %w", err)
	}

	// 设置连接池参数
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetMaxOpenConns(100)
	sqlDB.SetConnMaxLifetime(time.Hour)

	// 测试连接
	if err := sqlDB.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	log.Println("Database connected successfully")
	return db, nil
}

func Migrate(db *gorm.DB) error {
	log.Println("Running database migrations...")

	err := db.AutoMigrate(
		&models.User{},
		&models.Account{},
		&models.Category{},
		&models.Member{},
		&models.Transaction{},
		&models.ExchangeRate{},
		&models.UserSetting{},
	)

	if err != nil {
		return fmt.Errorf("failed to run migrations: %w", err)
	}

	log.Println("Database migrations completed successfully")
	return nil
}

// SeedData 插入初始数据
func SeedData(db *gorm.DB) error {
	log.Println("Seeding initial data...")

	// 创建默认分类
	categories := []models.Category{
		{Name: "工资", Type: "income", Color: "#10B981", Icon: "💰"},
		{Name: "投资收益", Type: "income", Color: "#059669", Icon: "📈"},
		{Name: "其他收入", Type: "income", Color: "#34D399", Icon: "💵"},
		{Name: "餐饮", Type: "expense", Color: "#EF4444", Icon: "🍽️"},
		{Name: "交通", Type: "expense", Color: "#F97316", Icon: "🚗"},
		{Name: "购物", Type: "expense", Color: "#EC4899", Icon: "🛍️"},
		{Name: "娱乐", Type: "expense", Color: "#8B5CF6", Icon: "🎬"},
		{Name: "医疗", Type: "expense", Color: "#06B6D4", Icon: "🏥"},
		{Name: "教育", Type: "expense", Color: "#3B82F6", Icon: "📚"},
		{Name: "其他支出", Type: "expense", Color: "#6B7280", Icon: "💸"},
	}

	for _, category := range categories {
		var existingCategory models.Category
		if err := db.Where("name = ? AND type = ?", category.Name, category.Type).First(&existingCategory).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				if err := db.Create(&category).Error; err != nil {
					return fmt.Errorf("failed to create category %s: %w", category.Name, err)
				}
			} else {
				return fmt.Errorf("failed to check category %s: %w", category.Name, err)
			}
		}
	}

	// 创建默认用户设置
	settings := []models.UserSetting{
		{Key: "default_currency", Value: "CNY"},
		{Key: "language", Value: "zh-CN"},
		{Key: "auto_update_rates", Value: "true"},
		{Key: "date_format", Value: "YYYY-MM-DD"},
	}

	for _, setting := range settings {
		var existingSetting models.UserSetting
		if err := db.Where("key = ?", setting.Key).First(&existingSetting).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				if err := db.Create(&setting).Error; err != nil {
					return fmt.Errorf("failed to create setting %s: %w", setting.Key, err)
				}
			} else {
				return fmt.Errorf("failed to check setting %s: %w", setting.Key, err)
			}
		}
	}

	log.Println("Initial data seeded successfully")
	return nil
}
