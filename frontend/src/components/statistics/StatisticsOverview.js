import React from "react";
import { formatCurrency, getCurrencyFlag } from "../../utils/currency";

const StatisticsOverview = ({
  stats,
  baseCurrency = "CNY",
  dateRange = "30d",
  className = "",
}) => {
  if (!stats) return null;

  const {
    totalAmount,
    totalCurrencies,
    mainCurrency,
    diversityIndex,
    riskAssessment,
    distribution,
  } = stats;

  // 获取日期范围描述
  const getDateRangeLabel = (range) => {
    const labels = {
      "7d": "最近7天",
      "30d": "最近30天",
      "90d": "最近90天",
      "1y": "最近1年",
      custom: "自定义时间",
    };
    return labels[range] || "指定时间";
  };

  // 计算增长趋势（模拟数据，实际应该从API获取）
  const getTrendData = () => {
    // 这里应该从API获取对比数据
    return {
      totalAmountChange: 12.5,
      currencyCountChange: 1,
      diversityChange: 0.2,
    };
  };

  const trendData = getTrendData();

  // 格式化多样性指数
  const formatDiversityIndex = (index) => {
    if (index < 0.5)
      return {
        level: "低",
        color: "text-red-600",
        description: "货币集中度较高",
      };
    if (index < 1.0)
      return {
        level: "中",
        color: "text-yellow-600",
        description: "货币分布适中",
      };
    return {
      level: "高",
      color: "text-green-600",
      description: "货币分布均衡",
    };
  };

  const diversityInfo = formatDiversityIndex(diversityIndex);

  // 获取风险等级颜色
  const getRiskColor = (level) => {
    const colors = {
      low: "text-green-600 bg-green-50 border-green-200",
      medium: "text-yellow-600 bg-yellow-50 border-yellow-200",
      high: "text-red-600 bg-red-50 border-red-200",
    };
    return colors[level] || colors.low;
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* 标题 */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900">统计概览</h3>
            <p className="text-sm text-gray-600">
              {getDateRangeLabel(dateRange)}
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">
              {formatCurrency(totalAmount, baseCurrency)}
            </div>
            <div className="text-sm text-gray-600">总金额</div>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* 主要指标 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* 总金额 */}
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
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {formatCurrency(totalAmount, baseCurrency)}
            </div>
            <div className="text-sm text-gray-600">总金额</div>
            {trendData.totalAmountChange !== 0 && (
              <div
                className={`text-xs mt-1 ${
                  trendData.totalAmountChange > 0
                    ? "text-green-600"
                    : "text-red-600"
                }`}
              >
                {trendData.totalAmountChange > 0 ? "+" : ""}
                {trendData.totalAmountChange.toFixed(1)}%
              </div>
            )}
          </div>

          {/* 货币种类 */}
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
                  d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9"
                />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {totalCurrencies}
            </div>
            <div className="text-sm text-gray-600">货币种类</div>
            {trendData.currencyCountChange !== 0 && (
              <div
                className={`text-xs mt-1 ${
                  trendData.currencyCountChange > 0
                    ? "text-green-600"
                    : "text-red-600"
                }`}
              >
                {trendData.currencyCountChange > 0 ? "+" : ""}
                {trendData.currencyCountChange}
              </div>
            )}
          </div>

          {/* 主要货币 */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <span className="text-2xl">
                {getCurrencyFlag(mainCurrency?.currency)}
              </span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {mainCurrency?.currency}
            </div>
            <div className="text-sm text-gray-600">
              主要货币 ({mainCurrency?.percentage}%)
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {formatCurrency(mainCurrency?.amount, baseCurrency)}
            </div>
          </div>

          {/* 多样性指数 */}
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <svg
                className="w-8 h-8 text-purple-500"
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
            </div>
            <div className={`text-2xl font-bold ${diversityInfo.color}`}>
              {diversityInfo.level}
            </div>
            <div className="text-sm text-gray-600">多样性</div>
            <div className="text-xs text-gray-500 mt-1">
              指数: {diversityIndex.toFixed(2)}
            </div>
          </div>
        </div>

        {/* 风险评估 */}
        <div className="mb-8">
          <h4 className="text-sm font-medium text-gray-900 mb-3">风险评估</h4>
          <div
            className={`p-4 rounded-lg border ${getRiskColor(
              riskAssessment.level
            )}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium">汇率风险等级</span>
              <span className="font-bold uppercase">
                {riskAssessment.level}
              </span>
            </div>
            <p className="text-sm mb-3">{riskAssessment.description}</p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">本币占比:</span>
                <span className="ml-2 font-medium">
                  {riskAssessment.baseCurrencyRatio.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-gray-600">外币占比:</span>
                <span className="ml-2 font-medium">
                  {riskAssessment.foreignCurrencyRatio.toFixed(1)}%
                </span>
              </div>
            </div>
            {riskAssessment.majorForeignCurrencies.length > 0 && (
              <div className="mt-3">
                <span className="text-gray-600 text-sm">主要外币:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {riskAssessment.majorForeignCurrencies.map(
                    (currency, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-white bg-opacity-50"
                      >
                        {getCurrencyFlag(currency.currency)} {currency.currency}{" "}
                        ({currency.percentage}%)
                      </span>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 货币分布详情 */}
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">货币分布</h4>
          <div className="space-y-3">
            {distribution.slice(0, 5).map((item, index) => (
              <div
                key={item.currency}
                className="flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      index === 0
                        ? "bg-blue-500"
                        : index === 1
                        ? "bg-green-500"
                        : index === 2
                        ? "bg-yellow-500"
                        : index === 3
                        ? "bg-purple-500"
                        : "bg-gray-500"
                    }`}
                  ></div>
                  <span className="text-lg">
                    {getCurrencyFlag(item.currency)}
                  </span>
                  <span className="font-medium text-gray-900">
                    {item.currency}
                  </span>
                  <span className="text-sm text-gray-500">
                    ({item.count} 笔)
                  </span>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-900">
                    {formatCurrency(item.convertedAmount, baseCurrency)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {item.percentage}%
                  </div>
                </div>
              </div>
            ))}

            {distribution.length > 5 && (
              <div className="text-center pt-2">
                <span className="text-sm text-gray-500">
                  还有 {distribution.length - 5} 种货币...
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 建议 */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 mb-2">分析建议</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            {diversityIndex < 0.5 && <li>• 考虑增加货币种类以分散风险</li>}
            {riskAssessment.level === "high" && (
              <li>• 外币占比较高，建议关注汇率变化</li>
            )}
            {mainCurrency?.percentage > 80 && (
              <li>• 主要货币占比过高，可考虑适当分散</li>
            )}
            {totalCurrencies > 5 && <li>• 货币种类较多，建议定期整理和优化</li>}
            <li>• 建议定期关注汇率变化，适时调整资产配置</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default StatisticsOverview;
