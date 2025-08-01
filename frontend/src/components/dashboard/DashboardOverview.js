import React from "react";
import { formatCurrency } from "../../utils/currency";

const DashboardOverview = ({
  overview,
  accounts,
  baseCurrency = "CNY",
  className = "",
}) => {
  if (!overview) return null;

  const {
    totalIncome = 0,
    totalExpense = 0,
    netIncome = 0,
    transactionCount = 0,
    accountCount = 0,
    currencyCount = 0,
  } = overview;

  const {
    totalAssets = 0,
    totalLiabilities = 0,
    netWorth = 0,
  } = accounts || {};

  // 计算变化趋势（模拟数据，实际应该从API获取）
  const getTrendData = () => {
    return {
      incomeChange: 8.5,
      expenseChange: -3.2,
      netIncomeChange: 15.7,
      assetsChange: 2.1,
    };
  };

  const trends = getTrendData();

  const getChangeIcon = (change) => {
    if (change > 0) {
      return (
        <svg
          className="w-4 h-4 text-green-500"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M5.293 7.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L6.707 7.707a1 1 0 01-1.414 0z"
            clipRule="evenodd"
          />
        </svg>
      );
    } else if (change < 0) {
      return (
        <svg
          className="w-4 h-4 text-red-500"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M14.707 12.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l2.293-2.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      );
    }
    return null;
  };

  const getChangeColor = (change) => {
    if (change > 0) return "text-green-600";
    if (change < 0) return "text-red-600";
    return "text-gray-600";
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* 标题 */}
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">财务概览</h3>
        <p className="text-sm text-gray-600">本月财务状况一览</p>
      </div>

      <div className="p-6">
        {/* 主要指标 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* 总收入 */}
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">总收入</p>
                <p className="text-2xl font-bold text-green-900">
                  {formatCurrency(totalIncome, baseCurrency)}
                </p>
                {trends.incomeChange !== 0 && (
                  <div
                    className={`flex items-center mt-1 ${getChangeColor(
                      trends.incomeChange
                    )}`}
                  >
                    {getChangeIcon(trends.incomeChange)}
                    <span className="text-sm ml-1">
                      {trends.incomeChange > 0 ? "+" : ""}
                      {trends.incomeChange.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3 bg-green-500 rounded-full">
                <svg
                  className="w-6 h-6 text-white"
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
            </div>
          </div>

          {/* 总支出 */}
          <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600">总支出</p>
                <p className="text-2xl font-bold text-red-900">
                  {formatCurrency(totalExpense, baseCurrency)}
                </p>
                {trends.expenseChange !== 0 && (
                  <div
                    className={`flex items-center mt-1 ${getChangeColor(
                      trends.expenseChange
                    )}`}
                  >
                    {getChangeIcon(trends.expenseChange)}
                    <span className="text-sm ml-1">
                      {trends.expenseChange > 0 ? "+" : ""}
                      {trends.expenseChange.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3 bg-red-500 rounded-full">
                <svg
                  className="w-6 h-6 text-white"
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
            </div>
          </div>

          {/* 净收入 */}
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">净收入</p>
                <p
                  className={`text-2xl font-bold ${
                    netIncome >= 0 ? "text-blue-900" : "text-red-900"
                  }`}
                >
                  {formatCurrency(netIncome, baseCurrency)}
                </p>
                {trends.netIncomeChange !== 0 && (
                  <div
                    className={`flex items-center mt-1 ${getChangeColor(
                      trends.netIncomeChange
                    )}`}
                  >
                    {getChangeIcon(trends.netIncomeChange)}
                    <span className="text-sm ml-1">
                      {trends.netIncomeChange > 0 ? "+" : ""}
                      {trends.netIncomeChange.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
              <div
                className={`p-3 rounded-full ${
                  netIncome >= 0 ? "bg-blue-500" : "bg-red-500"
                }`}
              >
                <svg
                  className="w-6 h-6 text-white"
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
              </div>
            </div>
          </div>

          {/* 总资产 */}
          <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">总资产</p>
                <p className="text-2xl font-bold text-purple-900">
                  {formatCurrency(totalAssets, baseCurrency)}
                </p>
                {trends.assetsChange !== 0 && (
                  <div
                    className={`flex items-center mt-1 ${getChangeColor(
                      trends.assetsChange
                    )}`}
                  >
                    {getChangeIcon(trends.assetsChange)}
                    <span className="text-sm ml-1">
                      {trends.assetsChange > 0 ? "+" : ""}
                      {trends.assetsChange.toFixed(1)}%
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3 bg-purple-500 rounded-full">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* 次要指标 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {transactionCount}
            </div>
            <div className="text-sm text-gray-600">本月交易</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {accountCount}
            </div>
            <div className="text-sm text-gray-600">活跃账户</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {currencyCount}
            </div>
            <div className="text-sm text-gray-600">货币种类</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {formatCurrency(netWorth, baseCurrency)}
            </div>
            <div className="text-sm text-gray-600">净资产</div>
          </div>
        </div>

        {/* 资产负债概览 */}
        {(totalAssets > 0 || totalLiabilities > 0) && (
          <div className="border-t border-gray-200 pt-6">
            <h4 className="text-sm font-medium text-gray-900 mb-4">
              资产负债概览
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-lg font-semibold text-green-600">
                  {formatCurrency(totalAssets, baseCurrency)}
                </div>
                <div className="text-sm text-gray-600">总资产</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-red-600">
                  {formatCurrency(totalLiabilities, baseCurrency)}
                </div>
                <div className="text-sm text-gray-600">总负债</div>
              </div>
              <div className="text-center">
                <div
                  className={`text-lg font-semibold ${
                    netWorth >= 0 ? "text-blue-600" : "text-red-600"
                  }`}
                >
                  {formatCurrency(netWorth, baseCurrency)}
                </div>
                <div className="text-sm text-gray-600">净资产</div>
              </div>
            </div>

            {/* 资产负债比例条 */}
            {totalAssets > 0 && (
              <div className="mt-4">
                <div className="flex h-4 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="bg-green-500"
                    style={{
                      width: `${
                        (totalAssets / (totalAssets + totalLiabilities)) * 100
                      }%`,
                    }}
                  ></div>
                  <div
                    className="bg-red-500"
                    style={{
                      width: `${
                        (totalLiabilities / (totalAssets + totalLiabilities)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <div className="flex justify-between mt-2 text-xs text-gray-600">
                  <span>
                    资产{" "}
                    {totalAssets > 0
                      ? `${(
                          (totalAssets / (totalAssets + totalLiabilities)) *
                          100
                        ).toFixed(1)}%`
                      : "0%"}
                  </span>
                  <span>
                    负债{" "}
                    {totalLiabilities > 0
                      ? `${(
                          (totalLiabilities /
                            (totalAssets + totalLiabilities)) *
                          100
                        ).toFixed(1)}%`
                      : "0%"}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardOverview;
