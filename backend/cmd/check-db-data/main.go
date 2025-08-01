package main

import (
	"fmt"
	"multi-currency-accounting/internal/models"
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
		panic(err)
	}

	// 检查汇率表
	var rates []models.ExchangeRate
	db.Find(&rates)
	fmt.Printf("汇率表中有 %d 条记录:\n", len(rates))
	for _, rate := range rates {
		fmt.Printf("%s -> %s: %.6f (来源: %s)\n", rate.FromCurrency, rate.ToCurrency, rate.Rate, rate.Source)
	}

	// 检查账户表中的货币
	var accounts []models.Account
	db.Find(&accounts)
	fmt.Printf("\n账户表中有 %d 个账户:\n", len(accounts))
	for _, account := range accounts {
		fmt.Printf("账户: %s, 货币: %s, 余额: %.2f\n", account.Name, account.Currency, account.Balance)
	}

	// 检查交易表中的货币
	var transactions []models.Transaction
	db.Limit(10).Find(&transactions)
	fmt.Printf("\n交易表中最近 %d 条交易:\n", len(transactions))
	for _, tx := range transactions {
		fmt.Printf("交易: %.2f %s, 类型: %s\n", tx.Amount, tx.Currency, tx.Type)
	}

	// 检查支持的货币种类
	var distinctCurrencies []string
	db.Model(&models.Account{}).Distinct("currency").Pluck("currency", &distinctCurrencies)
	fmt.Printf("\n账户表中使用的货币种类: %v\n", distinctCurrencies)

	var distinctTxCurrencies []string
	db.Model(&models.Transaction{}).Distinct("currency").Pluck("currency", &distinctTxCurrencies)
	fmt.Printf("交易表中使用的货币种类: %v\n", distinctTxCurrencies)

	var distinctRateCurrencies []string
	db.Model(&models.ExchangeRate{}).Distinct("from_currency").Pluck("from_currency", &distinctRateCurrencies)
	fmt.Printf("汇率表中的源货币种类: %v\n", distinctRateCurrencies)
}
