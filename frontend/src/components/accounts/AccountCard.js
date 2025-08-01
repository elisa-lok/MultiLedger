import React from "react";
import { Button } from "../common";
import { formatCurrency, getCurrencyFlag } from "../../utils/currency";

const AccountCard = ({
  account,
  isSelected = false,
  onClick,
  onEdit,
  onDelete,
  showActions = true,
  getTypeLabel,
  getTypeColor,
  className = "",
}) => {
  const handleCardClick = (e) => {
    // 如果点击的是操作按钮，不触发卡片点击
    if (e.target.closest(".action-button")) {
      return;
    }
    onClick && onClick();
  };

  const getBalanceColor = (balance, type) => {
    if (type === "credit") {
      // 信用账户：负数是好的（欠款少），正数是坏的（欠款多）
      return balance <= 0 ? "text-green-600" : "text-red-600";
    } else {
      // 其他账户：正数是好的，负数是坏的
      return balance >= 0 ? "text-green-600" : "text-red-600";
    }
  };

  const getBalanceIcon = (balance, type) => {
    const isPositive = type === "credit" ? balance <= 0 : balance >= 0;

    if (isPositive) {
      return (
        <svg
          className="w-4 h-4 text-green-500"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clipRule="evenodd"
          />
        </svg>
      );
    } else {
      return (
        <svg
          className="w-4 h-4 text-red-500"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clipRule="evenodd"
          />
        </svg>
      );
    }
  };

  return (
    <div
      className={`
        relative p-4 bg-white rounded-lg border-2 transition-all duration-200 cursor-pointer
        ${
          isSelected
            ? "border-blue-500 shadow-lg ring-2 ring-blue-200"
            : "border-gray-200 hover:border-gray-300 hover:shadow-md"
        }
        ${!account.is_active ? "opacity-60" : ""}
        ${className}
      `}
      onClick={handleCardClick}
    >
      {/* 账户状态指示器 */}
      {!account.is_active && (
        <div className="absolute top-2 right-2">
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            已停用
          </span>
        </div>
      )}

      {/* 账户基本信息 */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 truncate">
            {account.name}
          </h3>
          <div className="flex items-center space-x-1">
            <span className="text-lg">{getCurrencyFlag(account.currency)}</span>
            <span className="text-sm font-medium text-gray-600">
              {account.currency}
            </span>
          </div>
        </div>

        {/* 账户类型 */}
        <div className="flex items-center justify-between mb-2">
          <span
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(
              account.type
            )}`}
          >
            {getTypeLabel(account.type)}
          </span>
        </div>

        {/* 账户描述 */}
        {account.description && (
          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
            {account.description}
          </p>
        )}
      </div>

      {/* 余额信息 */}
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">余额</span>
          <div className="flex items-center space-x-1">
            {getBalanceIcon(account.balance, account.type)}
          </div>
        </div>
        <div
          className={`text-xl font-bold ${getBalanceColor(
            account.balance,
            account.type
          )}`}
        >
          {formatCurrency(account.balance, account.currency)}
        </div>

        {/* 信用账户额外信息 */}
        {account.type === "credit" && (
          <div className="text-xs text-gray-500 mt-1">
            {account.balance <= 0
              ? "无欠款"
              : `欠款 ${formatCurrency(
                  Math.abs(account.balance),
                  account.currency
                )}`}
          </div>
        )}
      </div>

      {/* 操作按钮 */}
      {showActions && (
        <div className="flex space-x-2">
          <Button
            onClick={onEdit}
            variant="outline"
            size="sm"
            className="action-button flex-1"
          >
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            编辑
          </Button>
          <Button
            onClick={onDelete}
            variant="danger"
            size="sm"
            className="action-button"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </Button>
        </div>
      )}

      {/* 最后更新时间 */}
      {account.updated_at && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            更新于 {new Date(account.updated_at).toLocaleString("zh-CN")}
          </p>
        </div>
      )}
    </div>
  );
};

export default AccountCard;
