package routes

import (
	"multi-currency-accounting/internal/handlers"
	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/services"

	"github.com/gin-gonic/gin"
)

// SetupBackupRoutes 设置备份路由
func SetupBackupRoutes(router *gin.Engine, backupService *services.BackupService, authService *services.AuthService) {
	backupHandler := handlers.NewBackupHandler(backupService)

	// 需要认证的备份路由
	backup := router.Group("/api/backup")
	backup.Use(middleware.AuthMiddleware(authService))
	{
		// 创建备份
		backup.POST("/create", backupHandler.CreateBackup)

		// 恢复备份
		backup.POST("/restore", backupHandler.RestoreBackup)

		// 上传备份文件
		backup.POST("/upload", backupHandler.UploadBackup)

		// 下载备份文件
		backup.GET("/download", backupHandler.DownloadBackup)

		// 获取备份信息
		backup.GET("/info", backupHandler.GetBackupInfo)

		// 列出备份文件
		backup.GET("/list", backupHandler.ListBackups)

		// 删除备份文件
		backup.DELETE("/:path", backupHandler.DeleteBackup)
	}

	// 管理员备份路由
	adminBackup := router.Group("/api/admin/backup")
	adminBackup.Use(middleware.AuthMiddleware(authService))
	adminBackup.Use(middleware.AdminMiddleware())
	{
		// 管理员可以创建全系统备份
		adminBackup.POST("/system/create", backupHandler.CreateBackup)

		// 管理员可以恢复全系统备份
		adminBackup.POST("/system/restore", backupHandler.RestoreBackup)

		// 管理员可以查看所有备份
		adminBackup.GET("/system/list", backupHandler.ListBackups)
	}
}
