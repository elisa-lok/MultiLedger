import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export const useNavigation = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const location = useLocation();
  const navigate = useNavigate();

  // Page title mapping
  const pageTitles = {
    "/": "Dashboard",
    "/quick-actions": "快速操作",
    "/accounts": "账户管理",
    "/transactions": "交易记录",
    "/statistics": "统计分析",
    "/transfers": "账户转账",
    "/trends": "趋势分析",
    "/categories": "分类分析",
    "/exchange-rates": "汇率查询",
    "/import": "数据导入",
    "/export": "数据导出",
    "/profile": "个人设置",
    "/settings": "系统设置",
    "/help": "帮助中心",
  };

  // Breadcrumb navigation mapping
  const breadcrumbMap = {
    "/": [{ name: "Home", path: "/" }],
    "/quick-actions": [
      { name: "首页", path: "/" },
      { name: "快速操作", path: "/quick-actions" },
    ],
    "/accounts": [
      { name: "首页", path: "/" },
      { name: "账户管理", path: "/accounts" },
    ],
    "/transactions": [
      { name: "首页", path: "/" },
      { name: "交易记录", path: "/transactions" },
    ],
    "/statistics": [
      { name: "首页", path: "/" },
      { name: "统计分析", path: "/statistics" },
    ],
  };

  // Update breadcrumb navigation
  useEffect(() => {
    const currentBreadcrumbs = breadcrumbMap[location.pathname] || [
      { name: "首页", path: "/" },
      { name: "未知页面", path: location.pathname },
    ];
    setBreadcrumbs(currentBreadcrumbs);
  }, [location.pathname]);

  // Get current page title
  const getCurrentPageTitle = () => {
    return pageTitles[location.pathname] || "Unknown Page";
  };

  // Check if path is active
  const isPathActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  // Navigate to specified path
  const navigateTo = (path, options = {}) => {
    navigate(path, options);
    // Close sidebar after navigation on mobile
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  // Go back to previous page
  const goBack = () => {
    navigate(-1);
  };

  // Refresh current page
  const refresh = () => {
    window.location.reload();
  };

  // Toggle sidebar state
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Close sidebar
  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // Listen for window resize, auto close sidebar on large screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return {
    sidebarOpen,
    breadcrumbs,
    currentPageTitle: getCurrentPageTitle(),
    isPathActive,
    navigateTo,
    goBack,
    refresh,
    toggleSidebar,
    closeSidebar,
    location,
    navigate,
  };
};
