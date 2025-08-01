import { useState, useEffect, createContext, useContext } from "react";

// 认证上下文
const AuthContext = createContext();

// 认证Provider组件
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 检查本地存储中的认证信息
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const userData = localStorage.getItem("userData");

        if (token && userData) {
          // 验证token是否有效
          const response = await fetch("/api/auth/verify", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (response.ok) {
            setUser(JSON.parse(userData));
            setIsAuthenticated(true);
          } else {
            // Token无效，清除本地存储
            localStorage.removeItem("authToken");
            localStorage.removeItem("userData");
          }
        }
      } catch (error) {
        console.error("认证检查失败:", error);
        // 出错时清除本地存储
        localStorage.removeItem("authToken");
        localStorage.removeItem("userData");
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (credentials) => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
      });

      if (response.ok) {
        const data = await response.json();
        const { token, user: userData } = data;

        // 保存到本地存储
        localStorage.setItem("authToken", token);
        localStorage.setItem("userData", JSON.stringify(userData));

        setUser(userData);
        setIsAuthenticated(true);

        return { success: true };
      } else {
        const error = await response.json();
        return { success: false, error: error.message };
      }
    } catch (error) {
      console.error("登录失败:", error);
      return { success: false, error: "网络错误，请稍后重试" };
    }
  };

  const logout = () => {
    // 清除本地存储
    localStorage.removeItem("authToken");
    localStorage.removeItem("userData");

    setUser(null);
    setIsAuthenticated(false);
  };

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// 使用认证的Hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth必须在AuthProvider内部使用");
  }
  return context;
};

// 权限检查Hook
export const usePermissions = () => {
  const { user } = useAuth();

  const hasPermission = (permission) => {
    if (!user || !user.permissions) return false;
    return user.permissions.includes(permission);
  };

  const hasRole = (role) => {
    if (!user || !user.roles) return false;
    return user.roles.includes(role);
  };

  return {
    hasPermission,
    hasRole,
    isAdmin: hasRole("admin"),
    canManageAccounts: hasPermission("manage_accounts"),
    canViewReports: hasPermission("view_reports"),
    canExportData: hasPermission("export_data"),
  };
};
