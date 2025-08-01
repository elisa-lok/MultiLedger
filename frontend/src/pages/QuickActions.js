import React from "react";
import { Link } from "react-router-dom";
// import { Button } from "../components/common";

const QuickActions = () => {
  const actions = [
    {
      title: "记录收入",
      description: "快速记录一笔收入交易",
      icon: "income",
      href: "/transactions?action=create&type=income",
      color: "green",
    },
    {
      title: "记录支出",
      description: "快速记录一笔支出交易",
      icon: "expense",
      href: "/transactions?action=create&type=expense",
      color: "red",
    },
    {
      title: "账户转账",
      description: "在不同账户之间转移资金",
      icon: "transfer",
      href: "/accounts?action=transfer",
      color: "blue",
    },
    {
      title: "创建账户",
      description: "添加新的银行账户或钱包",
      icon: "account",
      href: "/accounts?action=create",
      color: "purple",
    },
    {
      title: "查看统计",
      description: "查看财务统计和分析报告",
      icon: "statistics",
      href: "/statistics",
      color: "yellow",
    },
    {
      title: "汇率查询",
      description: "查看最新的汇率信息",
      icon: "exchange",
      href: "/exchange-rates",
      color: "indigo",
    },
  ];

  const getIcon = (iconName) => {
    const icons = {
      income: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 11l5-5m0 0l5 5m-5-5v12"
          />
        </svg>
      ),
      expense: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 13l-5 5m0 0l-5-5m5 5V6"
          />
        </svg>
      ),
      transfer: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
          />
        </svg>
      ),
      account: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      ),
      statistics: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      ),
      exchange: (
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
          />
        </svg>
      ),
    };
    return icons[iconName] || null;
  };

  const getColorClasses = (color) => {
    const colors = {
      green: "bg-green-50 hover:bg-green-100 border-green-200 text-green-700",
      red: "bg-red-50 hover:bg-red-100 border-red-200 text-red-700",
      blue: "bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700",
      purple:
        "bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-700",
      yellow:
        "bg-yellow-50 hover:bg-yellow-100 border-yellow-200 text-yellow-700",
      indigo:
        "bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700",
    };
    return (
      colors[color] ||
      "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700"
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">快速操作</h1>
          <p className="mt-2 text-gray-600">选择下面的操作快速完成常用任务</p>
        </div>

        {/* 快速操作网格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {actions.map((action) => (
            <Link
              key={action.title}
              to={action.href}
              className={`block p-6 border rounded-lg transition-colors ${getColorClasses(
                action.color
              )}`}
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">{getIcon(action.icon)}</div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium">{action.title}</h3>
                  <p className="mt-1 text-sm opacity-75">
                    {action.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* 最近使用的操作 */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">最近使用</h2>
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="text-center py-8">
              <svg
                className="w-12 h-12 text-gray-400 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-gray-500">暂无最近使用的操作</p>
              <p className="text-sm text-gray-400 mt-1">
                使用上面的快速操作后，这里会显示您最近的操作历史
              </p>
            </div>
          </div>
        </div>

        {/* 快捷键提示 */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="w-5 h-5 text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">快捷键提示</h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>
                  • 按{" "}
                  <kbd className="px-2 py-1 bg-white border border-blue-300 rounded text-xs">
                    Ctrl + N
                  </kbd>{" "}
                  快速创建新交易
                </p>
                <p>
                  • 按{" "}
                  <kbd className="px-2 py-1 bg-white border border-blue-300 rounded text-xs">
                    Ctrl + T
                  </kbd>{" "}
                  快速转账
                </p>
                <p>
                  • 按{" "}
                  <kbd className="px-2 py-1 bg-white border border-blue-300 rounded text-xs">
                    Ctrl + S
                  </kbd>{" "}
                  查看统计
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickActions;
