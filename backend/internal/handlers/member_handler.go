package handlers

import (
	"net/http"

	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/models"
	"multi-currency-accounting/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
)

// MemberHandler 成员处理器
type MemberHandler struct {
	memberService *services.MemberService
	validator     *validator.Validate
}

// NewMemberHandler 创建成员处理器
func NewMemberHandler(memberService *services.MemberService) *MemberHandler {
	return &MemberHandler{
		memberService: memberService,
		validator:     validator.New(),
	}
}

// CreateMember 创建成员
func (h *MemberHandler) CreateMember(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var req models.MemberCreateRequest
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
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 创建成员
	member, err := h.memberService.CreateMember(&req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "CREATE_FAILED",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "成员创建成功",
		"data":    member,
	})
}

// GetMember 获取成员详情
func (h *MemberHandler) GetMember(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "成员ID不能为空",
			"code":  "MISSING_ID",
		})
		return
	}

	member, err := h.memberService.GetMemberByID(id, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": err.Error(),
			"code":  "NOT_FOUND",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": member,
	})
}

// GetMembers 获取成员列表
func (h *MemberHandler) GetMembers(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	var isActive *bool
	// 解析查询参数
	if a := c.Query("is_active"); a != "" {
		active := a == "true"
		isActive = &active
	}

	members, err := h.memberService.GetMembers(userID, isActive)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
			"code":  "QUERY_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": members,
	})
}

// UpdateMember 更新成员
func (h *MemberHandler) UpdateMember(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "成员ID不能为空",
			"code":  "MISSING_ID",
		})
		return
	}

	var req models.MemberUpdateRequest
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
			"error":   "数据验证失败",
			"code":    "VALIDATION_ERROR",
			"details": err.Error(),
		})
		return
	}

	// 更新成员
	member, err := h.memberService.UpdateMember(id, &req, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "UPDATE_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "成员更新成功",
		"data":    member,
	})
}

// DeleteMember 删除成员
func (h *MemberHandler) DeleteMember(c *gin.Context) {
	userID, exists := middleware.GetCurrentUserID(c)
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "用户未认证",
			"code":  "NOT_AUTHENTICATED",
		})
		return
	}

	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "成员ID不能为空",
			"code":  "MISSING_ID",
		})
		return
	}

	if err := h.memberService.DeleteMember(id, userID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": err.Error(),
			"code":  "DELETE_FAILED",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "成员删除成功",
	})
}
