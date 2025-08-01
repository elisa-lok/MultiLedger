import {
  CurrencyAggregator,
  aggregateTransactionsByCurrency,
  calculateMultiCurrencyStats,
} from "../currencyAggregation";

describe("CurrencyAggregator", () => {
  let aggregator;

  beforeEach(() => {
    aggregator = new CurrencyAggregator("CNY");
    aggregator.setExchangeRates({
      USD_CNY: 6.5,
      EUR_CNY: 7.2,
      GBP_CNY: 8.1,
    });
  });

  describe("Exchange Rate Management", () => {
    test("sets and gets exchange rates correctly", () => {
      expect(aggregator.getExchangeRate("USD", "CNY")).toBe(6.5);
      expect(aggregator.getExchangeRate("EUR", "CNY")).toBe(7.2);
    });

    test("calculates reverse exchange rates", () => {
      expect(aggregator.getExchangeRate("CNY", "USD")).toBeCloseTo(1 / 6.5, 5);
    });

    test("returns 1 for same currency", () => {
      expect(aggregator.getExchangeRate("CNY", "CNY")).toBe(1);
      expect(aggregator.getExchangeRate("USD", "USD")).toBe(1);
    });

    test("calculates cross rates through base currency", () => {
      // USD to EUR should be (USD to CNY) / (EUR to CNY) = 6.5 / 7.2
      const rate = aggregator.getExchangeRate("USD", "EUR");
      expect(rate).toBeCloseTo(6.5 / 7.2, 5);
    });

    test("returns default rate for unknown currency pairs", () => {
      expect(aggregator.getExchangeRate("JPY", "KRW")).toBe(1);
    });
  });

  describe("Amount Conversion", () => {
    test("converts amounts correctly", () => {
      expect(aggregator.convertAmount(100, "USD", "CNY")).toBe(650);
      expect(aggregator.convertAmount(100, "EUR", "CNY")).toBe(720);
    });

    test("converts to base currency by default", () => {
      expect(aggregator.convertAmount(100, "USD")).toBe(650);
    });

    test("handles same currency conversion", () => {
      expect(aggregator.convertAmount(100, "CNY", "CNY")).toBe(100);
    });
  });

  describe("Transaction Aggregation", () => {
    const mockTransactions = [
      {
        amount: 100,
        currency: "USD",
        type: "income",
        category: "salary",
        date: "2023-01-01",
      },
      {
        amount: 200,
        currency: "USD",
        type: "expense",
        category: "food",
        date: "2023-01-01",
      },
      {
        amount: 150,
        currency: "EUR",
        type: "expense",
        category: "food",
        date: "2023-01-02",
      },
    ];

    test("aggregates by currency correctly", () => {
      const result = aggregator.aggregateTransactions(mockTransactions, {
        groupBy: "currency",
      });

      expect(result.groups).toHaveLength(2);
      expect(result.groups[0].key).toBe("USD");
      expect(result.groups[0].originalAmount).toBe(300); // 100 + 200
      expect(result.groups[0].convertedAmount).toBe(1950); // 300 * 6.5
      expect(result.groups[0].count).toBe(2);
    });

    test("aggregates by type correctly", () => {
      const result = aggregator.aggregateTransactions(mockTransactions, {
        groupBy: "type",
      });

      const incomeGroup = result.groups.find((g) => g.key === "income");
      const expenseGroup = result.groups.find((g) => g.key === "expense");

      expect(incomeGroup.originalAmount).toBe(100);
      expect(incomeGroup.convertedAmount).toBe(650); // 100 * 6.5

      expect(expenseGroup.originalAmount).toBe(350); // 200 + 150
      expect(expenseGroup.convertedAmount).toBe(2380); // (200 * 6.5) + (150 * 7.2)
    });

    test("aggregates by category correctly", () => {
      const result = aggregator.aggregateTransactions(mockTransactions, {
        groupBy: "category",
      });

      const foodGroup = result.groups.find((g) => g.key === "food");
      expect(foodGroup.originalAmount).toBe(350); // 200 + 150
      expect(foodGroup.convertedAmount).toBe(2380); // (200 * 6.5) + (150 * 7.2)
    });

    test("calculates summary correctly", () => {
      const result = aggregator.aggregateTransactions(mockTransactions);

      expect(result.summary.totalCount).toBe(3);
      expect(result.summary.currencies).toEqual(["USD", "EUR"]);
      expect(result.summary.totalAmount).toBe(3030); // 650 + 1300 + 1080
    });
  });

  describe("Currency Distribution", () => {
    const mockTransactions = [
      { amount: 100, currency: "USD" },
      { amount: 200, currency: "USD" },
      { amount: 150, currency: "EUR" },
    ];

    test("generates currency distribution correctly", () => {
      const distribution =
        aggregator.generateCurrencyDistribution(mockTransactions);

      expect(distribution).toHaveLength(2);

      const usdData = distribution.find((d) => d.currency === "USD");
      expect(usdData.originalAmount).toBe(300);
      expect(usdData.convertedAmount).toBe(1950);
      expect(usdData.count).toBe(2);
      expect(usdData.exchangeRate).toBe(6.5);
    });

    test("sorts by converted amount descending", () => {
      const distribution =
        aggregator.generateCurrencyDistribution(mockTransactions);

      expect(distribution[0].currency).toBe("USD"); // 1950 CNY
      expect(distribution[1].currency).toBe("EUR"); // 1080 CNY
    });

    test("calculates percentages correctly", () => {
      const distribution =
        aggregator.generateCurrencyDistribution(mockTransactions);
      const total = distribution.reduce((sum, d) => sum + d.convertedAmount, 0);

      const usdPercentage = ((1950 / total) * 100).toFixed(2);
      expect(distribution[0].percentage).toBe(usdPercentage);
    });
  });

  describe("Time Series Data", () => {
    const mockTransactions = [
      {
        amount: 100,
        currency: "USD",
        type: "income",
        date: "2023-01-01",
      },
      {
        amount: 200,
        currency: "EUR",
        type: "expense",
        date: "2023-01-01",
      },
      {
        amount: 150,
        currency: "USD",
        type: "expense",
        date: "2023-01-02",
      },
    ];

    test("generates daily time series data", () => {
      const timeSeriesData = aggregator.generateTimeSeriesData(
        mockTransactions,
        "day"
      );

      expect(timeSeriesData).toHaveLength(2);
      expect(timeSeriesData[0].date).toBe("2023-01-01");
      expect(timeSeriesData[1].date).toBe("2023-01-02");
    });

    test("calculates daily totals correctly", () => {
      const timeSeriesData = aggregator.generateTimeSeriesData(
        mockTransactions,
        "day"
      );

      // 2023-01-01: 100 USD + 200 EUR = 650 + 1440 = 2090 CNY
      expect(timeSeriesData[0].totalAmount).toBe(2090);
      expect(timeSeriesData[0].totalCount).toBe(2);

      // 2023-01-02: 150 USD = 975 CNY
      expect(timeSeriesData[1].totalAmount).toBe(975);
      expect(timeSeriesData[1].totalCount).toBe(1);
    });

    test("separates income and expense correctly", () => {
      const timeSeriesData = aggregator.generateTimeSeriesData(
        mockTransactions,
        "day"
      );

      expect(timeSeriesData[0].income).toBe(650); // 100 USD
      expect(timeSeriesData[0].expense).toBe(1440); // 200 EUR
      expect(timeSeriesData[1].expense).toBe(975); // 150 USD
    });
  });

  describe("Currency Statistics", () => {
    const mockTransactions = [
      { amount: 1000, currency: "CNY" },
      { amount: 100, currency: "USD" }, // 650 CNY
      { amount: 50, currency: "EUR" }, // 360 CNY
    ];

    test("calculates currency stats correctly", () => {
      const stats = aggregator.calculateCurrencyStats(mockTransactions);

      expect(stats.totalCurrencies).toBe(3);
      expect(stats.totalAmount).toBe(2010); // 1000 + 650 + 360
      expect(stats.mainCurrency.currency).toBe("CNY");
      expect(stats.mainCurrency.amount).toBe(1000);
    });

    test("calculates diversity index", () => {
      const stats = aggregator.calculateCurrencyStats(mockTransactions);

      expect(stats.diversityIndex).toBeGreaterThan(0);
      expect(stats.diversityIndex).toBeLessThan(2); // Max entropy for 3 items is log2(3) ≈ 1.58
    });

    test("assesses exchange rate risk", () => {
      const stats = aggregator.calculateCurrencyStats(mockTransactions);

      expect(stats.riskAssessment.level).toBeDefined();
      expect(stats.riskAssessment.baseCurrencyRatio).toBeCloseTo(49.75, 1); // 1000/2010 * 100
      expect(stats.riskAssessment.foreignCurrencyRatio).toBeCloseTo(50.25, 1);
    });
  });

  describe("Utility Functions", () => {
    test("aggregateTransactionsByCurrency works correctly", () => {
      const transactions = [
        { amount: 100, currency: "USD" },
        { amount: 200, currency: "EUR" },
      ];

      const result = aggregateTransactionsByCurrency(transactions, "CNY");
      expect(result).toHaveLength(2);
      expect(result[0].currency).toBe("EUR"); // Higher converted amount
    });

    test("calculateMultiCurrencyStats works correctly", () => {
      const transactions = [
        { amount: 100, currency: "USD" },
        { amount: 200, currency: "CNY" },
      ];

      const stats = calculateMultiCurrencyStats(transactions, "CNY");
      expect(stats.totalCurrencies).toBe(2);
      expect(stats.mainCurrency.currency).toBe("CNY");
    });
  });

  describe("Edge Cases", () => {
    test("handles empty transaction array", () => {
      const result = aggregator.aggregateTransactions([]);
      expect(result.groups).toEqual([]);
      expect(result.summary.totalCount).toBe(0);
    });

    test("handles transactions without dates", () => {
      const transactions = [{ amount: 100, currency: "USD" }];

      const timeSeriesData = aggregator.generateTimeSeriesData(transactions);
      expect(timeSeriesData).toEqual([]);
    });

    test("handles transactions with missing properties", () => {
      const transactions = [
        { amount: 100 }, // Missing currency
        { currency: "USD" }, // Missing amount
        {}, // Empty transaction
      ];

      const result = aggregator.aggregateTransactions(transactions);
      expect(result.groups).toHaveLength(2); // 'Unknown' and 'USD'
    });

    test("handles zero amounts correctly", () => {
      const transactions = [
        { amount: 0, currency: "USD" },
        { amount: 100, currency: "USD" },
      ];

      const distribution =
        aggregator.generateCurrencyDistribution(transactions);
      expect(distribution[0].originalAmount).toBe(100);
      expect(distribution[0].count).toBe(2);
    });
  });
});
