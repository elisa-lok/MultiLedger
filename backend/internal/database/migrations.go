package database

import (
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"gorm.io/gorm"
)

// MigrationRecord 记录已执行的迁移
type MigrationRecord struct {
	ID        uint   `gorm:"primaryKey"`
	Migration string `gorm:"uniqueIndex;not null"`
	BatchID   int    `gorm:"not null"`
}

// RunSQLMigrations 执行SQL迁移文件
func RunSQLMigrations(db *gorm.DB, migrationsPath string) error {
	// 确保迁移记录表存在
	if err := db.AutoMigrate(&MigrationRecord{}); err != nil {
		return fmt.Errorf("failed to create migrations table: %w", err)
	}

	// 读取迁移文件
	files, err := os.ReadDir(migrationsPath)
	if err != nil {
		return fmt.Errorf("failed to read migrations directory: %w", err)
	}

	// 过滤并排序SQL文件
	var sqlFiles []string
	for _, file := range files {
		if !file.IsDir() && strings.HasSuffix(file.Name(), ".sql") {
			sqlFiles = append(sqlFiles, file.Name())
		}
	}
	sort.Strings(sqlFiles)

	// 获取已执行的迁移
	var executedMigrations []MigrationRecord
	db.Find(&executedMigrations)

	executedMap := make(map[string]bool)
	for _, migration := range executedMigrations {
		executedMap[migration.Migration] = true
	}

	// 获取下一个批次ID
	var lastBatch int
	db.Model(&MigrationRecord{}).Select("COALESCE(MAX(batch_id), 0)").Scan(&lastBatch)
	nextBatch := lastBatch + 1

	// 执行未执行的迁移
	for _, filename := range sqlFiles {
		if executedMap[filename] {
			log.Printf("Migration %s already executed, skipping", filename)
			continue
		}

		log.Printf("Running migration: %s", filename)

		// 读取SQL文件
		sqlPath := filepath.Join(migrationsPath, filename)
		sqlContent, err := os.ReadFile(sqlPath)
		if err != nil {
			return fmt.Errorf("failed to read migration file %s: %w", filename, err)
		}

		// 执行SQL
		if err := db.Exec(string(sqlContent)).Error; err != nil {
			return fmt.Errorf("failed to execute migration %s: %w", filename, err)
		}

		// 记录迁移
		migrationRecord := MigrationRecord{
			Migration: filename,
			BatchID:   nextBatch,
		}
		if err := db.Create(&migrationRecord).Error; err != nil {
			return fmt.Errorf("failed to record migration %s: %w", filename, err)
		}

		log.Printf("Migration %s completed successfully", filename)
	}

	return nil
}
