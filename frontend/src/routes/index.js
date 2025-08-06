import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import {
  Dashboard,
  Accounts,
  Transactions,
  Statistics,
  QuickActions,
  NotFound,
} from "../pages";

// Route configuration
export const routeConfig = [
  {
    path: "/",
    element: Dashboard,
    name: "仪表板",
    icon: "dashboard",
    showInNav: true,
  },
  {
    path: "/quick-actions",
    element: QuickActions,
    name: "快速操作",
    icon: "quick",
    showInNav: false,
  },
  {
    path: "/accounts",
    element: Accounts,
    name: "账户管理",
    icon: "accounts",
    showInNav: true,
  },
  {
    path: "/transactions",
    element: Transactions,
    name: "交易记录",
    icon: "transactions",
    showInNav: true,
  },
  {
    path: "/statistics",
    element: Statistics,
    name: "统计分析",
    icon: "statistics",
    showInNav: true,
  },
];

// Route guard component
const ProtectedRoute = ({ children, isAuthenticated = true }) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Main route component
const AppRoutes = ({ isAuthenticated = true }) => {
  return (
    <Routes>
      {routeConfig.map((route) => (
        <Route
          key={route.path}
          path={route.path}
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <route.element />
            </ProtectedRoute>
          }
        />
      ))}

      {/* 额外的路由 */}
      <Route
        path="/transfers"
        element={<Navigate to="/accounts?action=transfer" replace />}
      />
      <Route
        path="/trends"
        element={<Navigate to="/statistics?view=trends" replace />}
      />
      <Route
        path="/categories"
        element={<Navigate to="/statistics?view=categories" replace />}
      />
      <Route
        path="/exchange-rates"
        element={<Navigate to="/statistics?view=exchange" replace />}
      />
      <Route
        path="/import"
        element={<Navigate to="/transactions?action=import" replace />}
      />
      <Route
        path="/export"
        element={<Navigate to="/transactions?action=export" replace />}
      />
      <Route
        path="/profile"
        element={<Navigate to="/settings?tab=profile" replace />}
      />
      <Route
        path="/settings"
        element={<Navigate to="/statistics?view=settings" replace />}
      />
      <Route
        path="/help"
        element={<Navigate to="/statistics?view=help" replace />}
      />

      {/* 404 页面 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
