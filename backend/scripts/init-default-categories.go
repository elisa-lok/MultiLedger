package main

import (
	"fmt"
	"log"
	"os"

	"multi-currency-accounting/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// 默认分类数据
var defaultCategories = []models.Category{
	// 收入分类
	{Name: "工资", Type: models.CategoryTypeIncome, SortOrder: 1, Icon: "💰", Color: "#10B981"},
	{Name: "奖金", Type: models.CategoryTypeIncome, SortOrder: 2, Icon: "🎁", Color: "#10B981"},
	{Name: "兼职", Type: models.CategoryTypeIncome, SortOrder: 3, Icon: "💼", Color: "#10B981"},
	{Name: "投资收益", Type: models.CategoryTypeIncome, SortOrder: 4, Icon: "📈", Color: "#10B981"},
	{Name: "其他收入", Type: models.CategoryTypeIncome, SortOrder: 5, Icon: "💵", Color: "#10B981"},

	// 支出分类
	{Name: "餐饮", Type: models.CategoryTypeExpense, SortOrder: 1, Icon: "🍽️", Color: "#EF4444"},
	{Name: "交通", Type: models.CategoryTypeExpense, SortOrder: 2, Icon: "🚗", Color: "#EF4444"},
	{Name: "购物", Type: models.CategoryTypeExpense, SortOrder: 3, Icon: "🛍️", Color: "#EF4444"},
	{Name: "娱乐", Type: models.CategoryTypeExpense, SortOrder: 4, Icon: "🎮", Color: "#EF4444"},
	{Name: "医疗", Type: models.CategoryTypeExpense, SortOrder: 5, Icon: "🏥", Color: "#EF4444"},
	{Name: "教育", Type: models.CategoryTypeExpense, SortOrder: 6, Icon: "📚", Color: "#EF4444"},
	{Name: "住房", Type: models.CategoryTypeExpense, SortOrder: 7, Icon: "🏠", Color: "#EF4444"},
	{Name: "通讯", Type: models.CategoryTypeExpense, SortOrder: 8, Icon: "📱", Color: "#EF4444"},
	{Name: "投资", Type: models.CategoryTypeExpense, SortOrder: 9, Icon: "💹", Color: "#EF4444"},
	{Name: "其他", Type: models.CategoryTypeExpense, SortOrder: 10, Icon: "📝", Color: "#EF4444"},
}

func main() {
	// 从环境变量获取数据库连接信息
	dbHost := os.Getenv("DB_HOST")
	if dbHost == "" {
		dbHost = "localhost"
	}

	dbPort := os.Getenv("DB_PORT")
	if dbPort == "" {
		dbPort = "5432"
	}

	dbUser := os.Getenv("DB_USER")
	if dbUser == "" {
		dbUser = "postgres"
	}

	dbPassword := os.Getenv("DB_PASSWORD")
	if dbPassword == "" {
		dbPassword = "password"
	}

	dbName := os.Getenv("DB_NAME")
	if dbName == "" {
		dbName = "multi_currency_accounting"
	}

	// 构建数据库连接字符串
	dsn := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		dbHost, dbPort, dbUser, dbPassword, dbName)

	// 连接数据库
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// 确保表存在
	if err := db.AutoMigrate(&models.Category{}); err != nil {
		log.Fatal("Failed to migrate database:", err)
	}

	// 插入默认分类
	for _, category := range defaultCategories {
		// 检查分类是否已存在
		var existingCategory models.Category
		result := db.Where("name = ? AND type = ?", category.Name, category.Type).First(&existingCategory)

		if result.Error == gorm.ErrRecordNotFound {
			// 分类不存在，创建新分类
			if err := db.Create(&category).Error; err != nil {
				log.Printf("Failed to create category %s: %v", category.Name, err)
			} else {
				log.Printf("Created default category: %s (%s)", category.Name, category.Type)
			}
		} else if result.Error == nil {
			// 分类已存在，跳过
			log.Printf("Category %s already exists, skipping", category.Name)
		} else {
			log.Printf("Error checking category %s: %v", category.Name, result.Error)
		}
	}

	log.Println("Default categories initialization completed!")
}
