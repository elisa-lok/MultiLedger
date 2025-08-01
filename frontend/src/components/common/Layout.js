import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from './index';

const Layout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = useAuth();
  
  const navigation = [
    { name: '仪表板', href: '/', icon: '📊' },
    { name: '账户', href: '/accounts', icon: '💳' },
    { name: '交易', href: '/transactions', icon: '💰' },
    { name: '分类', href: '/categories', icon: '🏷️' },
    { name: '成员', href: '/members', icon: '👥' },
    { name: '统计', href: '/statistics', icon: '📈' },
  ];

  const isActive = (href) => {
    return location.pathname === href;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center">
                <h1 className="text-xl font-semibold text-gray-900">
                  💱 多货币记账系统
                </h1>
              </Link>
            </div>
            
            <div className="flex items-center space-x-8">
              {isLoggedIn && (
                <nav className="flex space-x-8">
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`
                        flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors
                        ${isActive(item.href)
                          ? 'text-blue-600 bg-blue-50'
                          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                        }
                      `}
                    >
                      <span>{item.icon}</span>
                      <span>{item.name}</span>
                    </Link>
                  ))}
                </nav>
              )}
              
              <div className="flex items-center space-x-4">
                {isLoggedIn ? (
                  <>
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-600">
                          {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                      </div>
                      <span className="text-sm text-gray-700">
                        {user?.username || '用户'}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLogout}
                    >
                      退出
                    </Button>
                  </>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/login')}
                    >
                      登录
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => navigate('/register')}
                    >
                      注册
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
