import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Dashboard from "../../../pages/Dashboard";

// Mock the chart components
jest.mock("../../../components/charts", () => ({
  TrendChart: ({ data, currency }) => (
    <div data-testid="trend-chart">Trend Chart - {currency}</div>
  ),
  CategoryChart: ({ data, currency }) => (
    <div data-testid="category-chart">Category Chart - {currency}</div>
  ),
  CurrencyChart: ({ data, baseCurrency }) => (
    <div data-testid="currency-chart">Currency Chart - {baseCurrency}</div>
  ),
}));

// Mock the transaction summary component
jest.mock("../../../components/transactions", () => ({
  TransactionSummary: ({ data }) => (
    <div data-testid="transaction-summary">Transaction Summary</div>
  ),
}));

// Mock the common components
jest.mock("../../../components/common", () => ({
  Button: ({ children, onClick, variant }) => (
    <button onClick={onClick} className={variant}>
      {children}
    </button>
  ),
  Loading: ({ text }) => <div data-testid="loading">{text}</div>,
  Toast: ({ message, type, onClose }) => (
    <div data-testid="toast" className={type} onClick={onClose}>
      {message}
    </div>
  ),
}));

// Mock the utility functions
jest.mock("../../../utils/currency", () => ({
  formatCurrency: (amount, currency) => `${currency} ${amount}`,
  getCurrencyFlag: (currency) => `flag-${currency}`,
}));

jest.mock("../../../utils/currencyAggregation", () => ({
  CurrencyAggregator: jest.fn().mockImplementation(() => ({
    setExchangeRates: jest.fn(),
    convertAmount: jest.fn((amount) => amount),
    generateTimeSeriesData: jest.fn(() => []),
  })),
}));

// Mock fetch
global.fetch = jest.fn();

const renderDashboard = () => {
  return render(
    <BrowserRouter>
      <Dashboard />
    </BrowserRouter>
  );
};

describe("Dashboard Component", () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  test("renders loading state initially", () => {
    // Mock fetch to never resolve
    fetch.mockImplementation(() => new Promise(() => {}));

    renderDashboard();

    expect(screen.getByTestId("loading")).toBeInTheDocument();
    expect(screen.getByText("加载仪表板数据中...")).toBeInTheDocument();
  });

  test("renders dashboard title and description", async () => {
    // Mock successful API responses
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    });

    renderDashboard();

    // Wait for loading to complete
    await screen.findByText("仪表板");

    expect(screen.getByText("仪表板")).toBeInTheDocument();
    expect(
      screen.getByText("欢迎回来，这里是您的财务概览")
    ).toBeInTheDocument();
  });

  test("renders quick action links", async () => {
    // Mock successful API responses
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    });

    renderDashboard();

    // Wait for loading to complete
    await screen.findByText("快速操作");

    expect(screen.getByText("记录交易")).toBeInTheDocument();
    expect(screen.getByText("账户转账")).toBeInTheDocument();
    expect(screen.getByText("创建账户")).toBeInTheDocument();
    expect(screen.getByText("查看统计")).toBeInTheDocument();
  });

  test("handles API error gracefully", async () => {
    // Mock API error
    fetch.mockRejectedValue(new Error("API Error"));

    renderDashboard();

    // Wait for error to be displayed
    await screen.findByText(/获取仪表板数据失败/);

    expect(screen.getByText(/获取仪表板数据失败/)).toBeInTheDocument();
  });

  test("renders empty state when no transactions", async () => {
    // Mock successful API responses with empty data
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    });

    renderDashboard();

    // Wait for loading to complete
    await screen.findByText("暂无交易记录");

    expect(screen.getByText("暂无交易记录")).toBeInTheDocument();
    expect(screen.getByText("创建第一笔交易")).toBeInTheDocument();
  });
});
