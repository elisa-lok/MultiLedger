import { formatCurrency } from "./currency";

/**
 * 多货币数据聚合工具类
 */
export class CurrencyAggregator {
  constructor(baseCurrency = "CNY") {
    this.baseCurrency = baseCurrency;
    this.exchangeRates = new Map();
  }

  /**
   * 设置汇率
   * @param {string} fromCurrency 源货币
   * @param {string} toCurrency 目标货币
   * @param {number} rate 汇率
   */
  setExchangeRate(fromCurrency, toCurrency, rate) {
    const key = `${fromCurrency}_${toCurrency}`;
    this.exchangeRates.set(key, rate);
  }

  /**
   * 批量设置汇率
   * @param {Object} rates 汇率对象 { 'USD_CNY': 6.5, 'EUR_CNY': 7.2 }
   */
  setExchangeRates(rates) {
    Object.entries(rates).forEach(([key, rate]) => {
      this.exchangeRates.set(key, rate);
    });
  }

  /**
   * 获取汇率
   * @param {string} fromCurrency 源货币
   * @param {string} toCurrency 目标货币
   * @returns {number} 汇率
   */
  getExchangeRate(fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) return 1;

    const directKey = `${fromCurrency}_${toCurrency}`;
    if (this.exchangeRates.has(directKey)) {
      return this.exchangeRates.get(directKey);
    }

    // 尝试反向汇率
    const reverseKey = `${toCurrency}_${fromCurrency}`;
    if (this.exchangeRates.has(reverseKey)) {
      return 1 / this.exchangeRates.get(reverseKey);
    }

    // 通过基础货币转换
    if (
      fromCurrency !== this.baseCurrency &&
      toCurrency !== this.baseCurrency
    ) {
      const fromToBase = this.getExchangeRate(fromCurrency, this.baseCurrency);
      const baseToTarget = this.getExchangeRate(this.baseCurrency, toCurrency);
      if (fromToBase && baseToTarget) {
        return fromToBase * baseToTarget;
      }
    }

    console.warn(`Exchange rate not found: ${fromCurrency} -> ${toCurrency}`);
    return 1; // 默认汇率
  }

  /**
   * 转换金额到指定货币
   * @param {number} amount 金额
   * @param {string} fromCurrency 源货币
   * @param {string} toCurrency 目标货币
   * @returns {number} 转换后的金额
   */
  convertAmount(amount, fromCurrency, toCurrency = this.baseCurrency) {
    const rate = this.getExchangeRate(fromCurrency, toCurrency);
    return amount * rate;
  }

  /**
   * 聚合多货币交易数据
   * @param {Array} transactions 交易数据
   * @param {Object} options 选项
   * @returns {Object} 聚合结果
   */
  aggregateTransactions(transactions, options = {}) {
    const {
      groupBy = "currency", // 'currency' | 'type' | 'category' | 'date'
      convertToBase = true,
      includeOriginal = true,
      dateFormat = "YYYY-MM-DD",
    } = options;

    const groups = {};
    const summary = {
      totalAmount: 0,
      totalCount: 0,
      currencies: new Set(),
      dateRange: { start: null, end: null },
    };

    transactions.forEach((transaction) => {
      const {
        amount = 0,
        currency = "Unknown",
        type = "unknown",
        category = "uncategorized",
        date,
        ...rest
      } = transaction;

      // 更新汇总信息
      summary.totalCount++;
      summary.currencies.add(currency);

      if (date) {
        const transactionDate = new Date(date);
        if (
          !summary.dateRange.start ||
          transactionDate < summary.dateRange.start
        ) {
          summary.dateRange.start = transactionDate;
        }
        if (!summary.dateRange.end || transactionDate > summary.dateRange.end) {
          summary.dateRange.end = transactionDate;
        }
      }

      // 确定分组键
      let groupKey;
      switch (groupBy) {
        case "currency":
          groupKey = currency;
          break;
        case "type":
          groupKey = type;
          break;
        case "category":
          groupKey = category;
          break;
        case "date":
          groupKey = date
            ? new Date(date).toISOString().split("T")[0]
            : "unknown";
          break;
        default:
          groupKey = "all";
      }

      // 初始化分组
      if (!groups[groupKey]) {
        groups[groupKey] = {
          key: groupKey,
          originalAmount: 0,
          convertedAmount: 0,
          count: 0,
          transactions: [],
          currencies: new Set(),
          types: new Set(),
          categories: new Set(),
        };
      }

      const group = groups[groupKey];

      // 更新分组数据
      group.originalAmount += amount;
      group.count++;
      group.transactions.push(transaction);
      group.currencies.add(currency);
      group.types.add(type);
      group.categories.add(category);

      // 转换金额
      if (convertToBase) {
        const convertedAmount = this.convertAmount(amount, currency);
        group.convertedAmount += convertedAmount;
        summary.totalAmount += convertedAmount;
      } else {
        summary.totalAmount += amount;
      }
    });

    // 转换为数组并排序
    const groupArray = Object.values(groups).map((group) => ({
      ...group,
      currencies: Array.from(group.currencies),
      types: Array.from(group.types),
      categories: Array.from(group.categories),
      averageAmount: group.count > 0 ? group.convertedAmount / group.count : 0,
    }));

    // 按转换后金额排序
    groupArray.sort((a, b) => b.convertedAmount - a.convertedAmount);

    return {
      groups: groupArray,
      summary: {
        ...summary,
        currencies: Array.from(summary.currencies),
        averageAmount:
          summary.totalCount > 0 ? summary.totalAmount / summary.totalCount : 0,
      },
    };
  }

  /**
   * 生成货币分布数据
   * @param {Array} transactions 交易数据
   * @returns {Array} 货币分布数据
   */
  generateCurrencyDistribution(transactions) {
    const result = this.aggregateTransactions(transactions, {
      groupBy: "currency",
    });

    return result.groups.map((group) => ({
      currency: group.key,
      originalAmount: group.originalAmount,
      convertedAmount: group.convertedAmount,
      count: group.count,
      percentage:
        result.summary.totalAmount > 0
          ? (
              (group.convertedAmount / result.summary.totalAmount) *
              100
            ).toFixed(2)
          : 0,
      exchangeRate: this.getExchangeRate(group.key, this.baseCurrency),
    }));
  }

  /**
   * 生成时间序列数据（多货币）
   * @param {Array} transactions 交易数据
   * @param {string} timeUnit 时间单位 'day' | 'week' | 'month'
   * @returns {Array} 时间序列数据
   */
  generateTimeSeriesData(transactions, timeUnit = "day") {
    // 按日期分组
    const dateGroups = {};

    transactions.forEach((transaction) => {
      if (!transaction.date) return;

      const date = new Date(transaction.date);
      let dateKey;

      switch (timeUnit) {
        case "week":
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          dateKey = weekStart.toISOString().split("T")[0];
          break;
        case "month":
          dateKey = `${date.getFullYear()}-${String(
            date.getMonth() + 1
          ).padStart(2, "0")}`;
          break;
        default: // day
          dateKey = date.toISOString().split("T")[0];
      }

      if (!dateGroups[dateKey]) {
        dateGroups[dateKey] = [];
      }
      dateGroups[dateKey].push(transaction);
    });

    // 为每个日期生成聚合数据
    const timeSeriesData = Object.entries(dateGroups).map(
      ([date, dayTransactions]) => {
        const currencyData = this.generateCurrencyDistribution(dayTransactions);
        const totalConverted = currencyData.reduce(
          (sum, item) => sum + item.convertedAmount,
          0
        );

        return {
          date,
          totalAmount: totalConverted,
          totalCount: dayTransactions.length,
          currencies: currencyData,
          // 按类型分组
          income: dayTransactions
            .filter((t) => t.type === "income")
            .reduce(
              (sum, t) => sum + this.convertAmount(t.amount, t.currency),
              0
            ),
          expense: dayTransactions
            .filter((t) => t.type === "expense")
            .reduce(
              (sum, t) => sum + this.convertAmount(t.amount, t.currency),
              0
            ),
          transfer: dayTransactions
            .filter((t) => t.type === "transfer")
            .reduce(
              (sum, t) => sum + this.convertAmount(t.amount, t.currency),
              0
            ),
        };
      }
    );

    // 按日期排序
    timeSeriesData.sort((a, b) => new Date(a.date) - new Date(b.date));

    return timeSeriesData;
  }

  /**
   * 计算货币统计信息
   * @param {Array} transactions 交易数据
   * @returns {Object} 统计信息
   */
  calculateCurrencyStats(transactions) {
    const distribution = this.generateCurrencyDistribution(transactions);
    const totalConverted = distribution.reduce(
      (sum, item) => sum + item.convertedAmount,
      0
    );

    // 主要货币（占比最大）
    const mainCurrency = distribution[0];

    // 货币多样性指数（基于香农熵）
    const diversityIndex = this.calculateDiversityIndex(distribution);

    // 汇率风险评估
    const riskAssessment = this.assessExchangeRateRisk(distribution);

    return {
      totalCurrencies: distribution.length,
      totalAmount: totalConverted,
      mainCurrency: mainCurrency
        ? {
            currency: mainCurrency.currency,
            amount: mainCurrency.convertedAmount,
            percentage: mainCurrency.percentage,
          }
        : null,
      diversityIndex,
      riskAssessment,
      distribution,
    };
  }

  /**
   * 计算多样性指数
   * @param {Array} distribution 分布数据
   * @returns {number} 多样性指数
   */
  calculateDiversityIndex(distribution) {
    const total = distribution.reduce(
      (sum, item) => sum + item.convertedAmount,
      0
    );
    if (total === 0) return 0;

    let entropy = 0;
    distribution.forEach((item) => {
      const proportion = item.convertedAmount / total;
      if (proportion > 0) {
        entropy -= proportion * Math.log2(proportion);
      }
    });

    return entropy;
  }

  /**
   * 评估汇率风险
   * @param {Array} distribution 分布数据
   * @returns {Object} 风险评估
   */
  assessExchangeRateRisk(distribution) {
    const baseCurrencyRatio =
      distribution.find((d) => d.currency === this.baseCurrency)?.percentage ||
      0;
    const foreignCurrencyRatio = 100 - baseCurrencyRatio;

    let riskLevel = "low";
    let riskDescription = "汇率风险较低";

    if (foreignCurrencyRatio > 70) {
      riskLevel = "high";
      riskDescription = "外币占比过高，汇率风险较大";
    } else if (foreignCurrencyRatio > 40) {
      riskLevel = "medium";
      riskDescription = "外币占比适中，需关注汇率变化";
    }

    return {
      level: riskLevel,
      description: riskDescription,
      baseCurrencyRatio,
      foreignCurrencyRatio,
      majorForeignCurrencies: distribution
        .filter((d) => d.currency !== this.baseCurrency)
        .slice(0, 3)
        .map((d) => ({ currency: d.currency, percentage: d.percentage })),
    };
  }

  /**
   * 格式化货币金额显示
   * @param {number} amount 金额
   * @param {string} currency 货币
   * @param {Object} options 选项
   * @returns {string} 格式化后的字符串
   */
  formatCurrencyAmount(amount, currency, options = {}) {
    const {
      showOriginal = true,
      showConverted = true,
      precision = 2,
    } = options;

    let result = formatCurrency(amount, currency);

    if (showConverted && currency !== this.baseCurrency) {
      const convertedAmount = this.convertAmount(amount, currency);
      const convertedStr = formatCurrency(convertedAmount, this.baseCurrency);

      if (showOriginal) {
        result += ` (≈ ${convertedStr})`;
      } else {
        result = convertedStr;
      }
    }

    return result;
  }
}

// 默认聚合器实例
export const defaultAggregator = new CurrencyAggregator("CNY");

// 便捷函数
export const aggregateTransactionsByCurrency = (
  transactions,
  baseCurrency = "CNY"
) => {
  const aggregator = new CurrencyAggregator(baseCurrency);
  return aggregator.generateCurrencyDistribution(transactions);
};

export const generateMultiCurrencyTimeSeriesData = (
  transactions,
  timeUnit = "day",
  baseCurrency = "CNY"
) => {
  const aggregator = new CurrencyAggregator(baseCurrency);
  return aggregator.generateTimeSeriesData(transactions, timeUnit);
};

export const calculateMultiCurrencyStats = (
  transactions,
  baseCurrency = "CNY"
) => {
  const aggregator = new CurrencyAggregator(baseCurrency);
  return aggregator.calculateCurrencyStats(transactions);
};
