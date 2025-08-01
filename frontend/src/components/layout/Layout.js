import React from "react";
import { Navbar, Sidebar } from "./";
import { Breadcrumb } from "../navigation";
import { useNavigation } from "../../hooks/useNavigation";

const Layout = ({ children, user, onLogout }) => {
  const {
    sidebarOpen,
    breadcrumbs,
    currentPageTitle,
    toggleSidebar,
    closeSidebar,
  } = useNavigation();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <Navbar user={user} onLogout={onLogout} onMenuClick={toggleSidebar} />

      {/* 侧边栏 */}
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      {/* 主内容区域 */}
      <div className="lg:pl-64">
        {/* 面包屑导航 */}
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <Breadcrumb items={breadcrumbs} />
            <h1 className="text-xl font-semibold text-gray-900">
              {currentPageTitle}
            </h1>
          </div>
        </div>

        {/* 页面内容 */}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
