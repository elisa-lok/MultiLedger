import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import Statistics from "../Statistics";

// Mock Chart.js components
jest.mock("../../components/charts", () => ({
  TrendChart: ({ data, type, currency }) => (
    <div data-testid="trend-chart" data-type={type} data-currency={currency}>
      Trend Chart with {data?.length || 0} data points
    </div>
  ),
  CategoryChart: ({ data, type, currency }) => (
    <div data-testid="category-chart" data-type={type} data-currency={currency}>
      Category Chart with {data?.length || 0} categories
    </div>
  ),
  CurrencyChart: ({ data, type, baseCurrency }) => (
    <div
      data-testid="currency-chart"
      data-type={type}
      data-base-currency={baseCurrency}
    >
      Currency Chart with {data?.length || 0} currencies
    </div>
  ),
  MultiCurrencyTrendChart: ({ data, baseCurrency, exchangeRates }) => (
    <div
      data-testid="multi-currency-trend-chart"
      data-base-currency={baseCurrency}
    >
      Multi Currency Trend Chart with {data?.length || 0} transactions
    </div>
  ),
}));

// Mock statistics components
jest.mock("../../components/statistics", () => ({
  StatisticsFilter: ({ filters, onFiltersChange }) => (
    <div data-testid="statistics-filter">
      <button onClick={() => onFiltersChange({ ...filters, dateRange: "7d" })}>
        Change Filter
      </button>
    </div>
  ),
  StatisticsOverview: ({ stats, baseCurrency }) => (
    <div data-testid="statistics-overview" data-base-currency={baseCurrency}>
      Overview: {stats?.totalAmount || 0}
    </div>
  ),
}));

// Mock fetch
global.fetch = jest.fn();

const mockTransactions = [
  {
    id: "1",
    amount: 1000,
    currency: "CNY",
    type: "income",
    category: "工资",
    date: "2023-01-01T00:00:00Z",
  },
  {
    id: "2",
    amount: 500,
    currency: "USD",
    type: "expense",
    category: "购物",
    date: "2023-01-02T00:00:00Z",
  },
];

const mockAccounts = [
  { id: "1", name: "支票账户", currency: "CNY" },
  { id: "2", name: "储蓄账户", currency: "USD" },
];

const mockExchangeRates = {
  USD_CNY: 6.5,
  EUR_CNY: 7.2,
};

describe("Statistics Page", () => {
  beforeEach(() => {
    fetch.mockClear();
    // 默认成功响应
    fetch.mockImplementation((url) => {
      if (url.includes("/api/transactions")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockTransactions, total: 2 }),
        });
      }
      if (url.includes("/api/accounts")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockAccounts }),
        });
      }
      if (url.includes("/api/exchange-rates")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: { rates: mockExchangeRates } }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({}),
      });
    });
  });

  test("renders page title and description", async () => {
    render(<Statistics />);

    expect(screen.getByText("统计分析")).toBeInTheDocument();
    expect(screen.getByText("多维度数据分析和可视化展示")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
  });

  test("shows loading state initially", () => {
    render(<Statistics />);

    expect(screen.getByText("加载统计数据中...")).toBeInTheDocument();
  });

  test("displays charts after loading", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("trend-chart")).toBeInTheDocument();
      expect(screen.getByTestId("category-chart")).toBeInTheDocument();
      expect(screen.getByTestId("currency-chart")).toBeInTheDocument();
      expect(
        screen.getByTestId("multi-currency-trend-chart")
      ).toBeInTheDocument();
    });
  });

  test("displays statistics filter and overview", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("statistics-filter")).toBeInTheDocument();
      expect(screen.getByTestId("statistics-overview")).toBeInTheDocument();
    });
  });

  test("changes base currency", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("trend-chart")).toBeInTheDocument();
    });

    // 查找货币选择器
    const currencySelect = screen.getByDisplayValue("🇨🇳 人民币 (CNY)");
    fireEvent.change(currencySelect, { target: { value: "USD" } });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("base_currency=USD")
      );
    });
  });

  test("refreshes data when refresh button is clicked", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("trend-chart")).toBeInTheDocument();
    });

    const refreshButton = screen.getByText("刷新");
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(6); // 初始3次 + 刷新3次
    });
  });

  test("handles filter changes", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("statistics-filter")).toBeInTheDocument();
    });

    // 模拟筛选器变化
    const changeFilterButton = screen.getByText("Change Filter");
    fireEvent.click(changeFilterButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(expect.stringContaining("range=7d"));
    });
  });

  test("toggles chart types", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("trend-chart")).toHaveAttribute(
        "data-type",
        "line"
      );
    });

    // 切换趋势图类型
    const toggleButtons = screen.getAllByText("柱状图");
    fireEvent.click(toggleButtons[0]); // 第一个是趋势图的切换按钮

    expect(screen.getByTestId("trend-chart")).toHaveAttribute(
      "data-type",
      "bar"
    );
  });

  test("toggles currency chart display mode", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("currency-chart")).toBeInTheDocument();
    });

    // 切换货币图显示模式
    const toggleButton = screen.getByText("原始金额");
    fireEvent.click(toggleButton);

    // 检查按钮文本是否变化
    expect(screen.getByText("转换金额")).toBeInTheDocument();
  });

  test("handles export functionality", async () => {
    // Mock URL.createObjectURL and related functions
    global.URL.createObjectURL = jest.fn(() => "mock-url");
    global.URL.revokeObjectURL = jest.fn();

    const mockAppendChild = jest.fn();
    const mockRemoveChild = jest.fn();
    const mockClick = jest.fn();

    document.body.appendChild = mockAppendChild;
    document.body.removeChild = mockRemoveChild;

    // Mock createElement to return an element with click method
    const originalCreateElement = document.createElement;
    document.createElement = jest.fn((tagName) => {
      if (tagName === "a") {
        return {
          href: "",
          download: "",
          click: mockClick,
        };
      }
      return originalCreateElement.call(document, tagName);
    });

    // Mock export API
    fetch.mockImplementation((url) => {
      if (url.includes("/api/statistics/export")) {
        return Promise.resolve({
          ok: true,
          blob: async () => new Blob(["mock pdf content"]),
        });
      }
      // 其他API调用保持原有mock
      if (url.includes("/api/transactions")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockTransactions, total: 2 }),
        });
      }
      if (url.includes("/api/accounts")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockAccounts }),
        });
      }
      if (url.includes("/api/exchange-rates")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: { rates: mockExchangeRates } }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({}),
      });
    });

    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("trend-chart")).toBeInTheDocument();
    });

    const exportButton = screen.getByText("导出报告");
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/statistics/export")
      );
    });

    // 清理 mocks
    document.createElement = originalCreateElement;
  });

  test("handles API errors gracefully", async () => {
    fetch.mockRejectedValueOnce(new Error("网络错误"));

    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByText("获取统计数据失败")).toBeInTheDocument();
    });

    // 检查重试按钮
    expect(screen.getByText("重试")).toBeInTheDocument();
  });

  test("retries loading when retry button is clicked", async () => {
    fetch.mockRejectedValueOnce(new Error("网络错误"));

    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByText("获取统计数据失败")).toBeInTheDocument();
    });

    // 重置fetch mock为成功响应
    fetch.mockImplementation((url) => {
      if (url.includes("/api/transactions")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockTransactions, total: 2 }),
        });
      }
      if (url.includes("/api/accounts")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockAccounts }),
        });
      }
      if (url.includes("/api/exchange-rates")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: { rates: mockExchangeRates } }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({}),
      });
    });

    // 点击重试按钮
    const retryButton = screen.getByText("重试");
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByTestId("trend-chart")).toBeInTheDocument();
    });
  });

  test("displays correct chart data", async () => {
    render(<Statistics />);

    await waitFor(() => {
      const trendChart = screen.getByTestId("trend-chart");
      expect(trendChart).toHaveAttribute("data-currency", "CNY");

      const currencyChart = screen.getByTestId("currency-chart");
      expect(currencyChart).toHaveAttribute("data-base-currency", "CNY");

      const multiCurrencyChart = screen.getByTestId(
        "multi-currency-trend-chart"
      );
      expect(multiCurrencyChart).toHaveAttribute("data-base-currency", "CNY");
    });
  });

  test("updates charts when base currency changes", async () => {
    render(<Statistics />);

    await waitFor(() => {
      expect(screen.getByTestId("currency-chart")).toHaveAttribute(
        "data-base-currency",
        "CNY"
      );
    });

    // 更改基础货币
    const currencySelect = screen.getByDisplayValue("🇨🇳 人民币 (CNY)");
    fireEvent.change(currencySelect, { target: { value: "USD" } });

    await waitFor(() => {
      expect(screen.getByTestId("currency-chart")).toHaveAttribute(
        "data-base-currency",
        "USD"
      );
      expect(screen.getByTestId("statistics-overview")).toHaveAttribute(
        "data-base-currency",
        "USD"
      );
    });
  });
});
