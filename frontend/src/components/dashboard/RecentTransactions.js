import React from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../../hooks/useCategoryTranslation";
import { formatCurrency, getCurrencyFlag } from "../../utils/currency";

const RecentTransactions = ({
  transactions = [],
  baseCurrency = "CNY",
  exchangeRates = {},
  className = "",
}) => {
  const { t } = useTranslation();
  const { getCategoryDisplayName } = useCategoryTranslation();

  const getCategoryLabel = (category) => {
    return getCategoryDisplayName(category);
  };
  const getTransactionTypeIcon = (type) => {
    const icons = {
      income: (
        <div className="p-2 bg-green-100 rounded-full">
          <svg
            className="w-4 h-4 text-green-600"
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
        </div>
      ),
      expense: (
        <div className="p-2 bg-red-100 rounded-full">
          <svg
            className="w-4 h-4 text-red-600"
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
        </div>
      ),
      transfer: (
        <div className="p-2 bg-blue-100 rounded-full">
          <svg
            className="w-4 h-4 text-blue-600"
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
        </div>
      ),
    };
    return icons[type] || icons.expense;
  };

  const getTransactionTypeLabel = (type) => {
    const labels = {
      income: "收入",
      expense: "支出",
      transfer: "转账",
    };
    return labels[type] || type;
  };

  const getTransactionTypeColor = (type) => {
    const colors = {
      income: "text-green-600",
      expense: "text-red-600",
      transfer: "text-blue-600",
    };
    return colors[type] || "text-gray-600";
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      return "今天";
    } else if (diffDays === 2) {
      return "昨天";
    } else if (diffDays <= 7) {
      return `${diffDays - 1}天前`;
    } else {
      return date.toLocaleDateString("zh-CN", {
        month: "short",
        day: "numeric",
      });
    }
  };

  const convertAmount = (amount, currency) => {
    if (currency === baseCurrency) return amount;
    const rate = exchangeRates[`${currency}_${baseCurrency}`] || 1;
    return amount * rate;
  };

  const formatTransactionAmount = (transaction) => {
    const { amount, currency, type } = transaction;
    const sign = type === "expense" ? "-" : "+";
    const originalAmount = formatCurrency(amount, currency);

    if (currency === baseCurrency) {
      return (
        <div className={`text-right ${getTransactionTypeColor(type)}`}>
          <div className="font-medium">
            {sign}
            {originalAmount}
          </div>
        </div>
      );
    }

    const convertedAmount = convertAmount(amount, currency);
    const convertedFormatted = formatCurrency(convertedAmount, baseCurrency);

    return (
      <div className={`text-right ${getTransactionTypeColor(type)}`}>
        <div className="font-medium">
          {sign}
          {originalAmount}
        </div>
        <div className="text-xs text-gray-500">
          ≈ {sign}
          {convertedFormatted}
        </div>
      </div>
    );
  };

  if (transactions.length === 0) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900">最近交易</h3>
            <button
              onClick={() => (window.location.href = "/transactions")}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              查看全部
            </button>
          </div>
        </div>
        <div className="p-8 text-center">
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
              d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <p className="text-gray-500">暂无交易记录</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* 标题 */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">最近交易</h3>
          <button
            onClick={() => (window.location.href = "/transactions")}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            查看全部
          </button>
        </div>
      </div>

      {/* 交易列表 */}
      <div className="divide-y divide-gray-200">
        {transactions.map((transaction) => (
          <div
            key={transaction.id}
            className="px-6 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center space-x-4">
              {/* 交易类型图标 */}
              <div className="flex-shrink-0">
                {getTransactionTypeIcon(transaction.type)}
              </div>

              {/* 交易信息 */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {getCategoryLabel(transaction.category || "未分类")}
                      </p>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          transaction.type === "income"
                            ? "bg-green-100 text-green-800"
                            : transaction.type === "expense"
                            ? "bg-red-100 text-red-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {getTransactionTypeLabel(transaction.type)}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 mt-1">
                      <p className="text-sm text-gray-500 truncate">
                        {transaction.description || "无描述"}
                      </p>
                      {transaction.account?.name && (
                        <>
                          <span className="text-gray-300">•</span>
                          <p className="text-sm text-gray-500">
                            {transaction.account.name}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 金额和时间 */}
                  <div className="flex-shrink-0 text-right">
                    {formatTransactionAmount(transaction)}
                    <div className="flex items-center justify-end space-x-1 mt-1">
                      <span className="text-sm">
                        {getCurrencyFlag(transaction.currency)}
                      </span>
                      <p className="text-xs text-gray-500">
                        {formatDate(transaction.date)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 标签 */}
                {transaction.tags && transaction.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {transaction.tags.slice(0, 3).map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700"
                      >
                        {tag}
                      </span>
                    ))}
                    {transaction.tags.length > 3 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">
                        +{transaction.tags.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 底部操作 */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            显示最近 {transactions.length} 笔交易
          </p>
          <div className="flex space-x-2">
            <button
              onClick={() => (window.location.href = "/transactions")}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              查看更多
            </button>
            <span className="text-gray-300">|</span>
            <button
              onClick={() =>
                (window.location.href = "/transactions?action=create")
              }
              className="text-sm text-green-600 hover:text-green-800 font-medium"
            >
              添加交易
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentTransactions;
