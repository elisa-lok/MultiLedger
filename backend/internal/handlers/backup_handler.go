package handlers

import (
	"net/http"
	"os"
	"path/filepath"
	"strconv"

	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
)

// BackupHandler 备份处理器
type BackupHandler struct {
	backupService *services.BackupService
	validator     *validator.Validate
}

// NewBackupHandler 创建备份处理器
func NewBackupHandler(backupService *services.BackupService) *BackupHandler {
	return &BackupHandler{
		backupService: backupService,
		validator:     validator.New(),
	}
}

// CreateBackupRequest 创建备份请求
type CreateBackupRequest struct {
	IncludeUsers         bool `json:"include_users"`
	IncludeAccounts      bool `json:"include_accounts"`
	IncludeTransactions  bool `json:"include_transactions"`
	IncludeExchangeRates bool `json:"include_exchange_rates"`
	UserOnly             bool `json:"user_only"` // 只备份当前用户的数据
	Compress             bool `json:"compress"`
}

// CreateBackup 创建备份
func (h *BackupHandler) CreateBackup(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req CreateBackupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	// 构建备份选项
	options := &services.BackupOptions{
		IncludeUsers:         req.IncludeUsers,
		IncludeAccounts:      req.IncludeAccounts,
		IncludeTransactions:  req.IncludeTransactions,
		IncludeExchangeRates: req.IncludeExchangeRates,
		Compress:             req.Compress,
	}

	// 如果只备份当前用户数据
	if req.UserOnly {
		options.UserID = &userID
	}

	// 创建备份
	backupPath, err := h.backupService.CreateBackup(options)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "创建备份失败",
			"code":    "BACKUP_CREATION_FAILED",
			"details": err.Error(),
		})
		return
	}

	// 获取备份信息
	backupInfo, err := h.backupService.GetBackupInfo(backupPath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "获取备份信息失败",
			"code":    "BACKUP_INFO_FAILED",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "备份创建成功",
		"data": gin.H{
			"backup_path": backupPath,
			"backup_info": backupInfo,
		},
	})
}

// RestoreBackupRequest 恢复备份请求
type RestoreBackupRequest struct {
	BackupFilePath       string `json:"backup_file_path" validate:"required"`
	RestoreUsers         bool   `json:"restore_users"`
	RestoreAccounts      bool   `json:"restore_accounts"`
	RestoreTransactions  bool   `json:"restore_transactions"`
	RestoreExchangeRates bool   `json:"restore_exchange_rates"`
	ClearExistingData    bool   `json:"clear_existing_data"`
	UserOnly             bool   `json:"user_only"` // 只恢复到当前用户
}

// RestoreBackup 恢复备份
func (h *BackupHandler) RestoreBackup(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req RestoreBackupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "请求格式错误",
			"code":    "INVALID_REQUEST",
			"details": err.Error(),
		})
		return
	}

	// 验证请求数据
	if err := h.validator.Struct(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "参数验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 构建恢复选项
	options := &services.RestoreOptions{
		BackupFilePath:       req.BackupFilePath,
		RestoreUsers:         req.RestoreUsers,
		RestoreAccounts:      req.RestoreAccounts,
		RestoreTransactions:  req.RestoreTransactions,
		RestoreExchangeRates: req.RestoreExchangeRates,
		ClearExistingData:    req.ClearExistingData,
	}

	// 如果只恢复到当前用户
	if req.UserOnly {
		options.UserID = &userID
	}

	// 恢复备份
	if err := h.backupService.RestoreBackup(options); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "恢复备份失败",
			"code":    "BACKUP_RESTORE_FAILED",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "备份恢复成功",
	})
}

// DownloadBackup 下载备份文件
func (h *BackupHandler) DownloadBackup(c *gin.Context) {
	backupPath := c.Query("path")
	if backupPath == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "备份文件路径不能为空",
			"code":  "MISSING_BACKUP_PATH",
		})
		return
	}

	// 安全检查：确保路径不包含危险字符
	if filepath.IsAbs(backupPath) || filepath.Clean(backupPath) != backupPath {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "无效的备份文件路径",
			"code":  "INVALID_BACKUP_PATH",
		})
		return
	}

	// 设置下载头
	filename := filepath.Base(backupPath)
	c.Header("Content-Description", "File Transfer")
	c.Header("Content-Transfer-Encoding", "binary")
	c.Header("Content-Disposition", "attachment; filename="+filename)
	c.Header("Content-Type", "application/octet-stream")

	// 发送文件
	c.File(backupPath)
}

// UploadBackup 上传备份文件
func (h *BackupHandler) UploadBackup(c *gin.Context) {
	file, err := c.FormFile("backup_file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "上传文件失败",
			"code":    "FILE_UPLOAD_FAILED",
			"details": err.Error(),
		})
		return
	}

	// 验证文件类型
	ext := filepath.Ext(file.Filename)
	if ext != ".json" && ext != ".zip" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "不支持的文件类型，只支持 .json 和 .zip 文件",
			"code":  "UNSUPPORTED_FILE_TYPE",
		})
		return
	}

	// 保存文件
	uploadPath := filepath.Join("uploads", file.Filename)
	if err := c.SaveUploadedFile(file, uploadPath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "保存上传文件失败",
			"code":    "FILE_SAVE_FAILED",
			"details": err.Error(),
		})
		return
	}

	// 获取备份信息
	backupInfo, err := h.backupService.GetBackupInfo(uploadPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "无效的备份文件",
			"code":    "INVALID_BACKUP_FILE",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "备份文件上传成功",
		"data": gin.H{
			"file_path":   uploadPath,
			"backup_info": backupInfo,
		},
	})
}

// GetBackupInfo 获取备份信息
func (h *BackupHandler) GetBackupInfo(c *gin.Context) {
	backupPath := c.Query("path")
	if backupPath == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "备份文件路径不能为空",
			"code":  "MISSING_BACKUP_PATH",
		})
		return
	}

	backupInfo, err := h.backupService.GetBackupInfo(backupPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "获取备份信息失败",
			"code":    "BACKUP_INFO_FAILED",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": backupInfo,
	})
}

// ListBackups 列出备份文件
func (h *BackupHandler) ListBackups(c *gin.Context) {
	backupDir := c.DefaultQuery("dir", ".")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 20
	}

	backupFiles, err := h.backupService.ListBackups(backupDir)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "列出备份文件失败",
			"code":    "LIST_BACKUPS_FAILED",
			"details": err.Error(),
		})
		return
	}

	// 分页处理
	total := len(backupFiles)
	start := (page - 1) * pageSize
	end := start + pageSize

	if start >= total {
		backupFiles = []string{}
	} else {
		if end > total {
			end = total
		}
		backupFiles = backupFiles[start:end]
	}

	// 获取每个备份文件的详细信息
	backupInfos := make([]gin.H, 0, len(backupFiles))
	for _, filePath := range backupFiles {
		info, err := h.backupService.GetBackupInfo(filePath)
		if err != nil {
			continue // 跳过无效的备份文件
		}

		backupInfos = append(backupInfos, gin.H{
			"file_path": filePath,
			"info":      info,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"data": gin.H{
			"backups": backupInfos,
			"pagination": gin.H{
				"page":        page,
				"page_size":   pageSize,
				"total":       total,
				"total_pages": (total + pageSize - 1) / pageSize,
			},
		},
	})
}

// DeleteBackup 删除备份文件
func (h *BackupHandler) DeleteBackup(c *gin.Context) {
	backupPath := c.Param("path")
	if backupPath == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "备份文件路径不能为空",
			"code":  "MISSING_BACKUP_PATH",
		})
		return
	}

	// 安全检查
	if filepath.IsAbs(backupPath) || filepath.Clean(backupPath) != backupPath {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "无效的备份文件路径",
			"code":  "INVALID_BACKUP_PATH",
		})
		return
	}

	// 删除文件
	if err := os.Remove(backupPath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "删除备份文件失败",
			"code":    "DELETE_BACKUP_FAILED",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "备份文件删除成功",
	})
}
