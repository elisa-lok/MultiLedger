package main

import (
	"fmt"
	"io/ioutil"
	"log"
	"os"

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

	// 读取SQL文件
	sqlContent, err := ioutil.ReadFile("scripts/fix_exchange_rates_table.sql")
	if err != nil {
		log.Fatal("Failed to read SQL file:", err)
	}

	// 执行SQL
	if err := db.Exec(string(sqlContent)).Error; err != nil {
		log.Fatal("Failed to execute SQL:", err)
	}

	fmt.Println("Exchange rates table fixed successfully!")
}
