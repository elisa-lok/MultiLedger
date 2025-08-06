import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "./index";
import LanguageSwitcher from "../LanguageSwitcher";

const Layout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, isLoggedIn, logout } = useAuth();

  const navigation = [
    { name: t("navigation.dashboard"), href: "/", icon: "📊" },
    { name: t("navigation.accounts"), href: "/accounts", icon: "💳" },
    { name: t("navigation.transactions"), href: "/transactions", icon: "💰" },
    { name: t("navigation.categories"), href: "/categories", icon: "🏷️" },
    { name: t("navigation.members"), href: "/members", icon: "👥" },
    { name: t("navigation.statistics"), href: "/statistics", icon: "📈" },
  ];

  const isActive = (href) => {
    return location.pathname === href;
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center">
                <h1 className="text-xl font-semibold text-gray-900">
                  💱 MultiLedger
                </h1>
              </Link>
            </div>

            <div className="flex items-center space-x-6">
              {isLoggedIn && (
                <nav className="flex space-x-4">
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`
                        flex items-center space-x-1 px-2 py-2 rounded-md text-sm font-medium transition-colors
                        ${
                          isActive(item.href)
                            ? "text-blue-600 bg-blue-50"
                            : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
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
                <LanguageSwitcher />
                {isLoggedIn ? (
                  <>
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-600">
                          {user?.username?.charAt(0)?.toUpperCase() || "U"}
                        </span>
                      </div>
                      <span className="text-sm text-gray-700">
                        {user?.username || t("common.user", "用户")}
                      </span>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleLogout}>
                      {t("common.logout")}
                    </Button>
                  </>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate("/login")}
                    >
                      {t("common.login")}
                    </Button>
                    <Button size="sm" onClick={() => navigate("/register")}>
                      {t("common.register")}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
