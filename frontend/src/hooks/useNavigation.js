import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export const useNavigation = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const location = useLocation();
  const navigate = useNavigate();

  // 页面标题映射
  const pageTitles = {
    "/": "仪表板",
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

  // 面包屑导航映射
  const breadcrumbMap = {
    "/": [{ name: "首页", path: "/" }],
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

  // 更新面包屑导航
  useEffect(() => {
    const currentBreadcrumbs = breadcrumbMap[location.pathname] || [
      { name: "首页", path: "/" },
      { name: "未知页面", path: location.pathname },
    ];
    setBreadcrumbs(currentBreadcrumbs);
  }, [location.pathname]);

  // 获取当前页面标题
  const getCurrentPageTitle = () => {
    return pageTitles[location.pathname] || "未知页面";
  };

  // 检查路径是否激活
  const isPathActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  // 导航到指定路径
  const navigateTo = (path, options = {}) => {
    navigate(path, options);
    // 在移动端导航后关闭侧边栏
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  // 返回上一页
  const goBack = () => {
    navigate(-1);
  };

  // 刷新当前页面
  const refresh = () => {
    window.location.reload();
  };

  // 切换侧边栏状态
  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // 关闭侧边栏
  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // 监听窗口大小变化，在大屏幕上自动关闭侧边栏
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
