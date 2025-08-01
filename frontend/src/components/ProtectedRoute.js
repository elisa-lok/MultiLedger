import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Loading } from './common';

const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const { isLoggedIn, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading size="lg" text="验证登录状态..." />
      </div>
    );
  }
  
  if (!isLoggedIn) {
    // 重定向到登录页面，并保存当前位置
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return children;
};

export default ProtectedRoute;