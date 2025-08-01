// 汇率服务
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

// 基础货币（用于统计）
const BASE_CURRENCY = "CNY";

// 默认汇率（当API不可用时使用）
const DEFAULT_EXCHANGE_RATES = {
  USD_CNY: 7.2,
  EUR_CNY: 7.8,
  JPY_CNY: 0.048,
  GBP_CNY: 9.1,
  HKD_CNY: 0.92,
  NZD_CNY: 4.3,
  CNY_CNY: 1.0,
};

class ExchangeRateService {
  constructor() {
    this.rates = { ...DEFAULT_EXCHANGE_RATES };
    this.lastUpdate = null;
    this.updateInterval = 60 * 60 * 1000; // 1小时更新一次
  }

  // 获取汇率
  async getExchangeRates() {
    try {
      // 检查是否需要更新汇率
      if (this.shouldUpdateRates()) {
        await this.fetchLatestRates();
      }
      return this.rates;
    } catch (error) {
      console.warn("获取汇率失败，使用默认汇率:", error);
      return this.rates;
    }
  }

  // 检查是否需要更新汇率
  shouldUpdateRates() {
    if (!this.lastUpdate) return true;
    return Date.now() - this.lastUpdate > this.updateInterval;
  }

  // 从API获取最新汇率
  async fetchLatestRates() {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/exchange-rates?base=${BASE_CURRENCY}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.rates) {
          this.rates = { ...this.rates, ...data.data.rates };
          this.lastUpdate = Date.now();
        }
      }
    } catch (error) {
      console.warn("从API获取汇率失败:", error);
    }
  }

  // 转换货币
  convertCurrency(amount, fromCurrency, toCurrency = BASE_CURRENCY) {
    if (fromCurrency === toCurrency) {
      return amount;
    }

    const rateKey = `${fromCurrency}_${toCurrency}`;
    const rate = this.rates[rateKey];

    if (rate) {
      return amount * rate;
    }

    // 如果没有直接汇率，尝试通过基础货币转换
    if (toCurrency === BASE_CURRENCY) {
      const baseRateKey = `${fromCurrency}_${BASE_CURRENCY}`;
      const baseRate = this.rates[baseRateKey];
      if (baseRate) {
        return amount * baseRate;
      }
    }

    // 如果仍然没有找到汇率，返回原金额并警告
    console.warn(`未找到汇率: ${fromCurrency} -> ${toCurrency}`);
    return amount;
  }

  // 批量转换交易数据
  convertTransactions(transactions, targetCurrency = BASE_CURRENCY) {
    return transactions.map((transaction) => ({
      ...transaction,
      convertedAmount: this.convertCurrency(
        transaction.amount,
        transaction.currency,
        targetCurrency
      ),
      originalAmount: transaction.amount,
      originalCurrency: transaction.currency,
      targetCurrency,
    }));
  }

  // 获取货币符号
  getCurrencySymbol(currency) {
    const symbols = {
      CNY: "¥",
      USD: "$",
      EUR: "€",
      JPY: "¥",
      GBP: "£",
      HKD: "HK$",
      NZD: "NZ$",
    };
    return symbols[currency] || currency;
  }

  // 格式化货币显示
  formatCurrency(amount, currency = BASE_CURRENCY) {
    const symbol = this.getCurrencySymbol(currency);
    return `${symbol}${Number(amount).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

// 创建单例实例
const exchangeRateService = new ExchangeRateService();

export default exchangeRateService;
export { BASE_CURRENCY };
