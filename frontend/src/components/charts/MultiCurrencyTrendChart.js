import React, { useMemo } from "react";
import BaseChart from "./BaseChart";
import { formatCurrency, getCurrencyFlag } from "../../utils/currency";
import { CurrencyAggregator } from "../../utils/currencyAggregation";

const MultiCurrencyTrendChart = ({
  data = [],
  exchangeRates = {},
  baseCurrency = "CNY",
  type = "line", // 'line' | 'bar'
  title = "多货币趋势图",
  showConverted = true,
  showOriginal = false,
  selectedCurrencies = [], // 空数组表示显示所有货币
  timeRange = "30d",
  className = "",
  height = 400,
  onDataPointClick,
  loading = false,
  error = null,
}) => {
  // 初始化聚合器
  const aggregator = useMemo(() => {
    const agg = new CurrencyAggregator(baseCurrency);
    agg.setExchangeRates(exchangeRates);
    return agg;
  }, [baseCurrency, exchangeRates]);

  // 处理数据
  const chartData = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        labels: [],
        datasets: [],
      };
    }

    // 按日期分组
    const dateGroups = {};
    data.forEach((transaction) => {
      if (!transaction.date) return;

      const date = new Date(transaction.date).toISOString().split("T")[0];
      if (!dateGroups[date]) {
        dateGroups[date] = [];
      }
      dateGroups[date].push(transaction);
    });

    // 生成时间序列数据
    const timeSeriesData = aggregator.generateTimeSeriesData(data, "day");

    // 获取所有涉及的货币
    const allCurrencies = new Set();
    timeSeriesData.forEach((dayData) => {
      dayData.currencies.forEach((currencyData) => {
        allCurrencies.add(currencyData.currency);
      });
    });

    // 过滤货币（如果指定了selectedCurrencies）
    const displayCurrencies =
      selectedCurrencies.length > 0
        ? selectedCurrencies.filter((currency) => allCurrencies.has(currency))
        : Array.from(allCurrencies);

    // 生成标签
    const labels = timeSeriesData.map((item) => {
      const date = new Date(item.date);
      if (timeRange === "7d") {
        return date.toLocaleDateString("zh-CN", {
          month: "short",
          day: "numeric",
        });
      } else if (timeRange === "30d") {
        return date.toLocaleDateString("zh-CN", {
          month: "short",
          day: "numeric",
        });
      } else if (timeRange === "90d") {
        return date.toLocaleDateString("zh-CN", {
          month: "short",
          day: "numeric",
        });
      } else {
        return date.toLocaleDateString("zh-CN", {
          year: "numeric",
          month: "short",
        });
      }
    });

    // 生成数据集
    const datasets = [];
    const colors = generateCurrencyColors(displayCurrencies.length);

    displayCurrencies.forEach((currency, index) => {
      const currencyData = timeSeriesData.map((dayData) => {
        const currencyInfo = dayData.currencies.find(
          (c) => c.currency === currency
        );
        if (!currencyInfo) return 0;

        return showConverted
          ? currencyInfo.convertedAmount
          : currencyInfo.originalAmount;
      });

      const flag = getCurrencyFlag(currency);
      const label =
        showConverted && currency !== baseCurrency
          ? `${flag} ${currency} (${baseCurrency})`
          : `${flag} ${currency}`;

      datasets.push({
        label,
        data: currencyData,
        borderColor: colors[index],
        backgroundColor:
          type === "bar" ? colors[index] + "80" : colors[index] + "20",
        fill: type === "line",
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: colors[index],
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        currency: currency, // 保存货币信息用于回调
      });
    });

    // 如果同时显示原始和转换后的数据
    if (showOriginal && showConverted) {
      const originalDatasets = displayCurrencies.map((currency, index) => {
        const currencyData = timeSeriesData.map((dayData) => {
          const currencyInfo = dayData.currencies.find(
            (c) => c.currency === currency
          );
          return currencyInfo ? currencyInfo.originalAmount : 0;
        });

        const flag = getCurrencyFlag(currency);
        const label = `${flag} ${currency} (原始)`;

        return {
          label,
          data: currencyData,
          borderColor: colors[index],
          backgroundColor:
            type === "bar" ? colors[index] + "40" : colors[index] + "10",
          fill: false,
          tension: 0.4,
          pointRadius: 2,
          pointHoverRadius: 4,
          pointBackgroundColor: colors[index],
          pointBorderColor: "#fff",
          pointBorderWidth: 1,
          borderDash: [5, 5], // 虚线表示原始数据
          currency: currency,
          isOriginal: true,
        };
      });

      datasets.push(...originalDatasets);
    }

    return {
      labels,
      datasets,
      timeSeriesData, // 保存原始数据用于其他用途
    };
  }, [
    data,
    aggregator,
    showConverted,
    showOriginal,
    selectedCurrencies,
    timeRange,
    baseCurrency,
    type,
  ]);

  // 生成货币颜色
  const generateCurrencyColors = (count) => {
    const baseColors = [
      "#3B82F6",
      "#EF4444",
      "#10B981",
      "#F59E0B",
      "#8B5CF6",
      "#EC4899",
      "#06B6D4",
      "#84CC16",
      "#F97316",
      "#6366F1",
      "#14B8A6",
      "#F43F5E",
      "#8B5A2B",
      "#059669",
      "#DC2626",
    ];

    return Array.from(
      { length: count },
      (_, i) => baseColors[i % baseColors.length]
    );
  };

  // 图表配置
  const options = useMemo(
    () => ({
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
              const label = context.dataset.label || "";
              const value = context.parsed.y;
              const currency = context.dataset.currency;
              const isOriginal = context.dataset.isOriginal;

              const displayCurrency =
                showConverted && !isOriginal ? baseCurrency : currency;
              return `${label}: ${formatCurrency(value, displayCurrency)}`;
            },
            afterBody: function (tooltipItems) {
              if (!chartData.timeSeriesData) return [];

              const dataIndex = tooltipItems[0].dataIndex;
              const dayData = chartData.timeSeriesData[dataIndex];

              if (!dayData) return [];

              const info = [
                `日期: ${dayData.date}`,
                `总交易: ${dayData.totalCount} 笔`,
                `总金额: ${formatCurrency(dayData.totalAmount, baseCurrency)}`,
              ];

              return info;
            },
          },
        },
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            usePointStyle: true,
            padding: 10,
            filter: function (legendItem, chartData) {
              // 可以在这里过滤图例项
              return true;
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "时间",
            font: {
              size: 12,
              weight: "bold",
            },
          },
          grid: {
            display: false,
          },
        },
        y: {
          title: {
            display: true,
            text: `金额 (${showConverted ? baseCurrency : "各货币"})`,
            font: {
              size: 12,
              weight: "bold",
            },
          },
          beginAtZero: true,
          ticks: {
            callback: function (value) {
              return formatCurrency(value, showConverted ? baseCurrency : "");
            },
          },
        },
      },
      interaction: {
        intersect: false,
        mode: "index",
      },
    }),
    [title, baseCurrency, showConverted, chartData.timeSeriesData]
  );

  const handleElementClick = (elementData) => {
    if (onDataPointClick && chartData.timeSeriesData) {
      const originalData = chartData.timeSeriesData[elementData.index];
      onDataPointClick({
        ...elementData,
        originalData,
        currency: elementData.dataset.currency,
      });
    }
  };

  // 计算统计信息
  const stats = useMemo(() => {
    if (!chartData.timeSeriesData || chartData.timeSeriesData.length === 0)
      return null;

    const totalAmount = chartData.timeSeriesData.reduce(
      (sum, day) => sum + day.totalAmount,
      0
    );
    const totalTransactions = chartData.timeSeriesData.reduce(
      (sum, day) => sum + day.totalCount,
      0
    );
    const avgDailyAmount =
      chartData.timeSeriesData.length > 0
        ? totalAmount / chartData.timeSeriesData.length
        : 0;

    // 获取涉及的货币
    const currenciesSet = new Set();
    chartData.timeSeriesData.forEach((day) => {
      day.currencies.forEach((c) => currenciesSet.add(c.currency));
    });

    // 计算最高和最低的日期
    const amounts = chartData.timeSeriesData.map((day) => day.totalAmount);
    const maxAmount = Math.max(...amounts);
    const minAmount = Math.min(...amounts);
    const maxIndex = amounts.indexOf(maxAmount);
    const minIndex = amounts.indexOf(minAmount);

    return {
      totalAmount,
      totalTransactions,
      avgDailyAmount,
      currencyCount: currenciesSet.size,
      currencies: Array.from(currenciesSet),
      maxAmount,
      minAmount,
      maxDate: chartData.timeSeriesData[maxIndex]?.date,
      minDate: chartData.timeSeriesData[minIndex]?.date,
      dateRange: {
        start: chartData.timeSeriesData[0]?.date,
        end: chartData.timeSeriesData[chartData.timeSeriesData.length - 1]
          ?.date,
      },
    };
  }, [chartData.timeSeriesData]);

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* 统计信息 */}
      {stats && (
        <div className="p-4 border-b border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {formatCurrency(stats.totalAmount, baseCurrency)}
              </div>
              <div className="text-sm text-gray-600">总金额</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {stats.totalTransactions}
              </div>
              <div className="text-sm text-gray-600">总交易数</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {formatCurrency(stats.avgDailyAmount, baseCurrency)}
              </div>
              <div className="text-sm text-gray-600">日均金额</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-900">
                {stats.currencyCount}
              </div>
              <div className="text-sm text-gray-600">货币种类</div>
            </div>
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
          emptyMessage="暂无多货币趋势数据"
        />
      </div>

      {/* 汇率信息 */}
      {Object.keys(exchangeRates).length > 0 && (
        <div className="p-4 bg-gray-50 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900 mb-2">当前汇率</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 text-xs text-gray-600">
            {Object.entries(exchangeRates).map(([pair, rate]) => {
              const [from, to] = pair.split("_");
              if (to === baseCurrency) {
                return (
                  <div key={pair} className="flex justify-between">
                    <span>
                      {getCurrencyFlag(from)} 1 {from} =
                    </span>
                    <span>
                      {rate.toFixed(4)} {to}
                    </span>
                  </div>
                );
              }
              return null;
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiCurrencyTrendChart;
