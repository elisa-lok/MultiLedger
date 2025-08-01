package routes

import (
	"multi-currency-accounting/internal/handlers"
	"multi-currency-accounting/internal/middleware"
	"multi-currency-accounting/internal/services"

	"github.com/gin-gonic/gin"
)

// SetupAuthRoutes 设置认证路由
func SetupAuthRoutes(router *gin.Engine, authService *services.AuthService) {
	authHandler := handlers.NewAuthHandler(authService)

	// 公开路由（不需要认证）
	auth := router.Group("/api/auth")
	{
		// 用户注册和登录
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)

		// 密码重置
		auth.POST("/password/reset", authHandler.RequestPasswordReset)
		auth.POST("/password/reset/confirm", authHandler.ConfirmPasswordReset)

		// 邮箱验证
		auth.GET("/email/verify/:token", authHandler.VerifyEmail)

		// 令牌刷新
		auth.POST("/refresh", authHandler.RefreshToken)
	}

	// 需要认证的路由
	authProtected := router.Group("/api/auth")
	authProtected.Use(middleware.AuthMiddleware(authService))
	{
		// 用户资料
		authProtected.GET("/profile", authHandler.GetProfile)
		authProtected.PUT("/profile", authHandler.UpdateProfile)

		// 密码修改
		authProtected.POST("/password/change", authHandler.ChangePassword)

		// 登出
		authProtected.POST("/logout", authHandler.Logout)

		// 令牌验证
		authProtected.GET("/verify", authHandler.VerifyToken)
	}

	// 管理员路由
	adminAuth := router.Group("/api/admin/auth")
	adminAuth.Use(middleware.AuthMiddleware(authService))
	adminAuth.Use(middleware.AdminMiddleware())
	{
		// 用户管理
		adminAuth.GET("/users", authHandler.GetUsers)
		// TODO: 添加更多管理员功能
		// adminAuth.PUT("/users/:id", authHandler.UpdateUser)
		// adminAuth.DELETE("/users/:id", authHandler.DeleteUser)
		// adminAuth.POST("/users/:id/activate", authHandler.ActivateUser)
		// adminAuth.POST("/users/:id/deactivate", authHandler.DeactivateUser)
	}
}
