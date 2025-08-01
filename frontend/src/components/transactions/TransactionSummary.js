import React from "react";
import { formatCurrency } from "../../utils/currency";

const TransactionSummary = ({ summary, className = "" }) => {
  if (!summary) return null;

  const {
    total_income = 0,
    total_expense = 0,
    total_transfer = 0,
    net_income = 0,
    transaction_count = 0,
    income_count = 0,
    expense_count = 0,
    transfer_count = 0,
    top_categories = [],
    currency_breakdown = {},
    period = "全部时间",
  } = summary;

  const getNetIncomeColor = (amount) => {
    if (amount > 0) return "text-green-600";
    if (amount < 0) return "text-red-600";
    return "text-gray-600";
  };

  const getNetIncomeIcon = (amount) => {
    if (amount > 0) {
      return (
        <svg
          className="w-5 h-5 text-green-500"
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
    } else if (amount < 0) {
      return (
        <svg
          className="w-5 h-5 text-red-500"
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
    } else {
      return (
        <svg
          className="w-5 h-5 text-gray-500"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z"
            clipRule="evenodd"
          />
        </svg>
      );
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* 标题 */}
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">交易汇总</h3>
        <p className="text-sm text-gray-600">{period}</p>
      </div>

      <div className="p-6">
        {/* 主要指标 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* 总收入 */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <svg
                className="w-8 h-8 text-green-500"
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
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(total_income, "CNY")}
            </div>
            <div className="text-sm text-gray-600">
              总收入 ({income_count} 笔)
            </div>
          </div>

          {/* 总支出 */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <svg
                className="w-8 h-8 text-red-500"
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
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(total_expense, "CNY")}
            </div>
            <div className="text-sm text-gray-600">
              总支出 ({expense_count} 笔)
            </div>
          </div>

          {/* 净收入 */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              {getNetIncomeIcon(net_income)}
            </div>
            <div
              className={`text-2xl font-bold ${getNetIncomeColor(net_income)}`}
            >
              {formatCurrency(net_income, "CNY")}
            </div>
            <div className="text-sm text-gray-600">净收入</div>
          </div>

          {/* 总交易数 */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <svg
                className="w-8 h-8 text-blue-500"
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
            </div>
            <div className="text-2xl font-bold text-blue-600">
              {transaction_count}
            </div>
            <div className="text-sm text-gray-600">总交易数</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 热门分类 */}
          {top_categories && top_categories.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-4">
                热门分类
              </h4>
              <div className="space-y-3">
                {top_categories.slice(0, 5).map((category, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-3 h-3 rounded-full ${
                          index === 0
                            ? "bg-red-500"
                            : index === 1
                            ? "bg-orange-500"
                            : index === 2
                            ? "bg-yellow-500"
                            : index === 3
                            ? "bg-green-500"
                            : "bg-blue-500"
                        }`}
                      ></div>
                      <span className="text-sm text-gray-900">
                        {category.name}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(category.amount, "CNY")}
                      </div>
                      <div className="text-xs text-gray-500">
                        {category.count} 笔
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 货币分布 */}
          {currency_breakdown && Object.keys(currency_breakdown).length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-4">
                货币分布
              </h4>
              <div className="space-y-3">
                {Object.entries(currency_breakdown).map(
                  ([currency, data], index) => (
                    <div
                      key={currency}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            index === 0
                              ? "bg-purple-500"
                              : index === 1
                              ? "bg-pink-500"
                              : index === 2
                              ? "bg-indigo-500"
                              : "bg-gray-500"
                          }`}
                        ></div>
                        <span className="text-sm text-gray-900">
                          {currency}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(data.total_amount || 0, currency)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {data.count || 0} 笔
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* 转账统计 */}
        {transfer_count > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <svg
                  className="w-5 h-5 text-blue-500"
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
                <span className="text-sm font-medium text-gray-900">
                  账户转账
                </span>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-blue-600">
                  {formatCurrency(total_transfer, "CNY")}
                </div>
                <div className="text-xs text-gray-500">
                  {transfer_count} 笔转账
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 收支比例 */}
        {(total_income > 0 || total_expense > 0) && (
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-4">收支比例</h4>
            <div className="relative">
              <div className="flex h-4 bg-gray-200 rounded-full overflow-hidden">
                {total_income > 0 && (
                  <div
                    className="bg-green-500"
                    style={{
                      width: `${
                        (total_income / (total_income + total_expense)) * 100
                      }%`,
                    }}
                  ></div>
                )}
                {total_expense > 0 && (
                  <div
                    className="bg-red-500"
                    style={{
                      width: `${
                        (total_expense / (total_income + total_expense)) * 100
                      }%`,
                    }}
                  ></div>
                )}
              </div>
              <div className="flex justify-between mt-2 text-xs text-gray-600">
                <span>
                  收入{" "}
                  {total_income > 0
                    ? `${(
                        (total_income / (total_income + total_expense)) *
                        100
                      ).toFixed(1)}%`
                    : "0%"}
                </span>
                <span>
                  支出{" "}
                  {total_expense > 0
                    ? `${(
                        (total_expense / (total_income + total_expense)) *
                        100
                      ).toFixed(1)}%`
                    : "0%"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TransactionSummary;
