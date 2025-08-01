package main

import (
	"fmt"
	"log"
	"multi-currency-accounting/internal/models"
	"os"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func main() {
	// 从环境变量获取数据库URL
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		databaseURL = "postgres://accounting_user:accounting_password@localhost:5432/multi_currency_accounting?sslmode=disable"
	}

	// 连接数据库
	db, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		log.Fatal("Failed to get database instance:", err)
	}
	defer sqlDB.Close()

	// 添加纽元汇率
	rates := []models.ExchangeRate{
		{
			FromCurrency: "NZD",
			ToCurrency:   "CNY",
			Rate:         4.3,
			Date:         time.Now(),
			Source:       "default",
		},
		{
			FromCurrency: "CNY",
			ToCurrency:   "NZD",
			Rate:         0.233,
			Date:         time.Now(),
			Source:       "default",
		},
	}

	for _, rate := range rates {
		// 检查是否已存在
		var existing models.ExchangeRate
		result := db.Where("from_currency = ? AND to_currency = ?", rate.FromCurrency, rate.ToCurrency).First(&existing)

		if result.Error == gorm.ErrRecordNotFound {
			// 不存在，创建新记录
			if err := db.Create(&rate).Error; err != nil {
				log.Printf("Failed to create rate %s->%s: %v", rate.FromCurrency, rate.ToCurrency, err)
			} else {
				fmt.Printf("Added rate: %s -> %s = %.6f\n", rate.FromCurrency, rate.ToCurrency, rate.Rate)
			}
		} else {
			fmt.Printf("Rate already exists: %s -> %s\n", rate.FromCurrency, rate.ToCurrency)
		}
	}

	fmt.Println("NZD rates added successfully!")
}
