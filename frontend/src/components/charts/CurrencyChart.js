import React, { useMemo } from "react";
import BaseChart from "./BaseChart";
import {
  formatCurrency,
  getCurrencyFlag,
  getCurrencyInfo,
} from "../../utils/currency";

const CurrencyChart = ({
  data = [],
  type = "doughnut", // 'pie' | 'doughnut' | 'bar' | 'horizontalBar'
  baseCurrency = "CNY",
  title = "货币分布",
  showExchangeRates = true,
  showConvertedValues = true,
  className = "",
  height = 400,
  onCurrencyClick,
  loading = false,
  error = null,
}) => {
  // 处理数据并进行货币转换
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        labels: [],
        datasets: [],
      };
    }

    // 按货币分组并计算总额
    const currencyGroups = data.reduce((groups, item) => {
      const currency = item.currency || "Unknown";
      if (!groups[currency]) {
        groups[currency] = {
          currency,
          originalAmount: 0,
          convertedAmount: 0,
          count: 0,
          exchangeRate: item.exchangeRate || 1,
        };
      }

      groups[currency].originalAmount += item.amount || 0;
      groups[currency].convertedAmount +=
        (item.amount || 0) * (item.exchangeRate || 1);
      groups[currency].count += 1;

      return groups;
    }, {});

    const processedData = Object.values(currencyGroups);

    // 按转换后金额排序
    processedData.sort((a, b) => b.convertedAmount - a.convertedAmount);

    const labels = processedData.map((item) => {
      const flag = getCurrencyFlag(item.currency);
      return `${flag} ${item.currency}`;
    });

    const amounts = showConvertedValues
      ? processedData.map((item) => item.convertedAmount)
      : processedData.map((item) => item.originalAmount);

    // 生成颜色
    const colors = generateCurrencyColors(processedData.length);

    const dataset = {
      data: amounts,
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 2,
      hoverBackgroundColor: colors.hover,
      hoverBorderWidth: 3,
    };

    // 为条形图添加标签
    if (type === "bar" || type === "horizontalBar") {
      dataset.label = showConvertedValues
        ? `金额 (${baseCurrency})`
        : "原始金额";
    }

    return {
      labels,
      datasets: [dataset],
      processedData, // 保存处理后的数据用于其他用途
    };
  }, [data, showConvertedValues, baseCurrency, type]);

  // 生成货币主题颜色
  const generateCurrencyColors = (count) => {
    const currencyColors = [
      "#3B82F6", // 蓝色 - USD
      "#EF4444", // 红色 - CNY
      "#10B981", // 绿色 - EUR
      "#F59E0B", // 黄色 - GBP
      "#8B5CF6", // 紫色 - JPY
      "#EC4899", // 粉色 - HKD
      "#06B6D4", // 青色 - AUD
      "#84CC16", // 绿黄 - CAD
      "#F97316", // 橙色 - SGD
      "#6366F1", // 靛蓝 - KRW
    ];

    const background = [];
    const border = [];
    const hover = [];

    for (let i = 0; i < count; i++) {
      const color = currencyColors[i % currencyColors.length];
      background.push(color + "80"); // 50% opacity
      border.push(color);
      hover.push(color + "CC"); // 80% opacity
    }

    return { background, border, hover };
  };

  // 图表配置
  const options = useMemo(() => {
    const baseOptions = {
      plugins: {
        title: {
          display: !!title,
          text: title,
          font: {
            size: 16,
            weight: "bold",
          },
          padding: {
            top: 10,
            bottom: 30,
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const label = context.label || "";
              const value = context.parsed || context.parsed.y || 0;
              const total = context.dataset.data.reduce(
                (sum, val) => sum + val,
                0
              );
              const percentage =
                total > 0 ? ((value / total) * 100).toFixed(1) : 0;

              const currency = label.split(" ")[1]; // 从标签中提取货币代码
              const displayCurrency = showConvertedValues
                ? baseCurrency
                : currency;

              if (type === "pie" || type === "doughnut") {
                return `${label}: ${formatCurrency(
                  value,
                  displayCurrency
                )} (${percentage}%)`;
              } else {
                return `${label}: ${formatCurrency(value, displayCurrency)}`;
              }
            },
            afterLabel: function (context) {
              if (!showExchangeRates || !chartData.processedData) return "";

              const dataItem = chartData.processedData[context.dataIndex];
              if (!dataItem || dataItem.currency === baseCurrency) return "";

              return `汇率: 1 ${
                dataItem.currency
              } = ${dataItem.exchangeRate.toFixed(4)} ${baseCurrency}`;
            },
          },
        },
        legend: {
          display: type === "pie" || type === "doughnut",
          position: "right",
          align: "center",
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            usePointStyle: true,
            padding: 15,
            generateLabels: function (chart) {
              const data = chart.data;
              if (data.labels.length && data.datasets.length) {
                return data.labels.map((label, i) => {
                  const dataset = data.datasets[0];
                  const value = dataset.data[i];
                  const total = dataset.data.reduce((sum, val) => sum + val, 0);
                  const percentage =
                    total > 0 ? ((value / total) * 100).toFixed(1) : 0;

                  return {
                    text: `${label} (${percentage}%)`,
                    fillStyle: dataset.backgroundColor[i],
                    strokeStyle: dataset.borderColor[i],
                    lineWidth: dataset.borderWidth,
                    hidden: false,
                    index: i,
                  };
                });
              }
              return [];
            },
          },
        },
      },
    };

    // 为条形图添加坐标轴配置
    if (type === "bar" || type === "horizontalBar") {
      const isHorizontal = type === "horizontalBar";
      const displayCurrency = showConvertedValues ? baseCurrency : "各货币";

      baseOptions.indexAxis = isHorizontal ? "y" : "x";
      baseOptions.scales = {
        [isHorizontal ? "x" : "y"]: {
          beginAtZero: true,
          ticks: {
            callback: function (value) {
              return formatCurrency(
                value,
                showConvertedValues ? baseCurrency : ""
              );
            },
          },
          title: {
            display: true,
            text: `金额 (${displayCurrency})`,
            font: {
              size: 12,
              weight: "bold",
            },
          },
        },
        [isHorizontal ? "y" : "x"]: {
          title: {
            display: true,
            text: "货币",
            font: {
              size: 12,
              weight: "bold",
            },
          },
        },
      };
    }

    return baseOptions;
  }, [
    title,
    baseCurrency,
    showConvertedValues,
    showExchangeRates,
    type,
    chartData.processedData,
  ]);

  const handleElementClick = (elementData) => {
    if (onCurrencyClick && chartData.processedData) {
      const originalData = chartData.processedData[elementData.index];
      onCurrencyClick({
        ...elementData,
        originalData,
      });
    }
  };

  // 计算统计信息
  const stats = useMemo(() => {
    if (!chartData.processedData || chartData.processedData.length === 0)
      return null;

    const totalOriginal = chartData.processedData.reduce(
      (sum, item) => sum + item.originalAmount,
      0
    );
    const totalConverted = chartData.processedData.reduce(
      (sum, item) => sum + item.convertedAmount,
      0
    );
    const totalCount = chartData.processedData.reduce(
      (sum, item) => sum + item.count,
      0
    );
    const currencyCount = chartData.processedData.length;

    // 计算主要货币（占比最大的货币）
    const mainCurrency = chartData.processedData[0];
    const mainCurrencyPercentage =
      totalConverted > 0
        ? ((mainCurrency.convertedAmount / totalConverted) * 100).toFixed(1)
        : 0;

    return {
      totalOriginal,
      totalConverted,
      totalCount,
      currencyCount,
      mainCurrency,
      mainCurrencyPercentage,
    };
  }, [chartData.processedData]);

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* 统计信息 */}
      {stats && (
        <div className="p-4 border-b border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {formatCurrency(
                  showConvertedValues
                    ? stats.totalConverted
                    : stats.totalOriginal,
                  showConvertedValues ? baseCurrency : ""
                )}
              </div>
              <div className="text-sm text-gray-600">
                {showConvertedValues ? `总金额 (${baseCurrency})` : "总金额"}
              </div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {stats.totalCount}
              </div>
              <div className="text-sm text-gray-600">交易笔数</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {stats.currencyCount}
              </div>
              <div className="text-sm text-gray-600">货币种类</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {getCurrencyFlag(stats.mainCurrency.currency)}{" "}
                {stats.mainCurrency.currency}
              </div>
              <div className="text-sm text-gray-600">
                主要货币 ({stats.mainCurrencyPercentage}%)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 货币详情列表 */}
      {chartData.processedData && chartData.processedData.length > 0 && (
        <div className="p-4 border-b border-gray-200">
          <h4 className="text-sm font-medium text-gray-900 mb-3">货币详情</h4>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {chartData.processedData.map((item, index) => (
              <div
                key={item.currency}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor: chartData.datasets[0].borderColor[index],
                    }}
                  ></div>
                  <span className="font-medium">
                    {getCurrencyFlag(item.currency)} {item.currency}
                  </span>
                  <span className="text-gray-500">({item.count} 笔)</span>
                </div>
                <div className="text-right">
                  <div className="font-medium">
                    {formatCurrency(item.originalAmount, item.currency)}
                  </div>
                  {showConvertedValues && item.currency !== baseCurrency && (
                    <div className="text-xs text-gray-500">
                      ≈ {formatCurrency(item.convertedAmount, baseCurrency)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 图表 */}
      <div className="p-6">
        <BaseChart
          type={type}
          data={chartData}
          options={options}
          height={height}
          onElementClick={handleElementClick}
          loading={loading}
          error={error}
          emptyMessage="暂无货币数据"
        />
      </div>

      {/* 汇率信息 */}
      {showExchangeRates &&
        chartData.processedData &&
        chartData.processedData.length > 1 && (
          <div className="p-4 bg-gray-50 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-2">汇率信息</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-600">
              {chartData.processedData
                .filter((item) => item.currency !== baseCurrency)
                .map((item) => (
                  <div key={item.currency} className="flex justify-between">
                    <span>1 {item.currency} =</span>
                    <span>
                      {item.exchangeRate.toFixed(4)} {baseCurrency}
                    </span>
                  </div>
                ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              * 汇率仅用于统计展示，实际汇率可能有所不同
            </p>
          </div>
        )}
    </div>
  );
};

export default CurrencyChart;
