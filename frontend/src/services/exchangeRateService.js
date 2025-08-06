// Exchange rate service
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

// Base currency (used for statistics)
const BASE_CURRENCY = "CNY";

// Default exchange rates (used when API is unavailable)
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
    this.updateInterval = 60 * 60 * 1000; // Update every 1 hour
  }

  // Get exchange rates
  async getExchangeRates() {
    try {
      // Check if rates need to be updated
      if (this.shouldUpdateRates()) {
        await this.fetchLatestRates();
      }
      return this.rates;
    } catch (error) {
      console.warn("Failed to get exchange rates, using default rates:", error);
      return this.rates;
    }
  }

  // Check if rates need to be updated
  shouldUpdateRates() {
    if (!this.lastUpdate) return true;
    return Date.now() - this.lastUpdate > this.updateInterval;
  }

  // Fetch latest rates from API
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
      console.warn("Failed to fetch rates from API:", error);
    }
  }

  // Convert currency
  convertCurrency(amount, fromCurrency, toCurrency = BASE_CURRENCY) {
    if (fromCurrency === toCurrency) {
      return amount;
    }

    const rateKey = `${fromCurrency}_${toCurrency}`;
    const rate = this.rates[rateKey];

    if (rate) {
      return amount * rate;
    }

    // If no direct rate, try to convert through base currency
    if (toCurrency === BASE_CURRENCY) {
      const baseRateKey = `${fromCurrency}_${BASE_CURRENCY}`;
      const baseRate = this.rates[baseRateKey];
      if (baseRate) {
        return amount * baseRate;
      }
    }

    // If still no rate found, return original amount with warning
    console.warn(`Exchange rate not found: ${fromCurrency} -> ${toCurrency}`);
    return amount;
  }

  // Batch convert transaction data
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

  // Get currency symbol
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

  // Format currency display
  formatCurrency(amount, currency = BASE_CURRENCY) {
    const symbol = this.getCurrencySymbol(currency);
    return `${symbol}${Number(amount).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

// Create singleton instance
const exchangeRateService = new ExchangeRateService();

export default exchangeRateService;
export { BASE_CURRENCY };
