import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import CurrencyChart from "../CurrencyChart";

// Mock Chart.js
jest.mock("react-chartjs-2", () => ({
  Chart: ({ data, options, type }) => (
    <div data-testid="chart" data-type={type}>
      <div data-testid="chart-data">{JSON.stringify(data)}</div>
      <div data-testid="chart-options">{JSON.stringify(options)}</div>
    </div>
  ),
}));

const mockData = [
  {
    currency: "CNY",
    amount: 1000,
    exchangeRate: 1,
  },
  {
    currency: "USD",
    amount: 500,
    exchangeRate: 6.5,
  },
  {
    currency: "EUR",
    amount: 300,
    exchangeRate: 7.2,
  },
];

describe("CurrencyChart", () => {
  test("renders chart with default props", () => {
    render(<CurrencyChart data={mockData} />);

    expect(screen.getByTestId("chart")).toBeInTheDocument();
    expect(screen.getByTestId("chart")).toHaveAttribute(
      "data-type",
      "doughnut"
    );
  });

  test("renders with custom title", () => {
    const title = "货币分布统计";
    render(<CurrencyChart data={mockData} title={title} />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.plugins.title.text).toBe(title);
  });

  test("displays statistics correctly", () => {
    render(<CurrencyChart data={mockData} baseCurrency="CNY" />);

    // 总金额 = 1000 + (500 * 6.5) + (300 * 7.2) = 1000 + 3250 + 2160 = 6410
    expect(screen.getByText("¥6,410.00")).toBeInTheDocument();

    // 交易笔数 = 3
    expect(screen.getByText("3")).toBeInTheDocument();

    // 货币种类 = 3
    expect(screen.getByText("3")).toBeInTheDocument();

    // 主要货币应该是USD（转换后金额最大）
    expect(screen.getByText(/🇺🇸 USD/)).toBeInTheDocument();
  });

  test("sorts currencies by converted amount", () => {
    render(<CurrencyChart data={mockData} baseCurrency="CNY" />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    // USD转换后: 500 * 6.5 = 3250 (最大)
    // EUR转换后: 300 * 7.2 = 2160 (第二)
    // CNY: 1000 (第三)
    expect(chartData.labels[0]).toContain("USD");
    expect(chartData.labels[1]).toContain("EUR");
    expect(chartData.labels[2]).toContain("CNY");
  });

  test("shows converted values when showConvertedValues is true", () => {
    render(
      <CurrencyChart
        data={mockData}
        showConvertedValues={true}
        baseCurrency="CNY"
      />
    );

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    // 应该显示转换后的金额
    expect(chartData.datasets[0].data).toEqual([3250, 2160, 1000]); // USD, EUR, CNY
  });

  test("shows original values when showConvertedValues is false", () => {
    render(<CurrencyChart data={mockData} showConvertedValues={false} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    // 应该显示原始金额，但仍按转换后金额排序
    expect(chartData.datasets[0].data).toEqual([500, 300, 1000]); // USD, EUR, CNY
  });

  test("displays currency details list", () => {
    render(<CurrencyChart data={mockData} baseCurrency="CNY" />);

    expect(screen.getByText("货币详情")).toBeInTheDocument();
    expect(screen.getByText("¥1,000.00")).toBeInTheDocument(); // CNY原始金额
    expect(screen.getByText("$500.00")).toBeInTheDocument(); // USD原始金额
    expect(screen.getByText("€300.00")).toBeInTheDocument(); // EUR原始金额
  });

  test("shows exchange rate information when showExchangeRates is true", () => {
    render(
      <CurrencyChart
        data={mockData}
        showExchangeRates={true}
        baseCurrency="CNY"
      />
    );

    expect(screen.getByText("汇率信息")).toBeInTheDocument();
    expect(screen.getByText("1 USD =")).toBeInTheDocument();
    expect(screen.getByText("6.5000 CNY")).toBeInTheDocument();
    expect(screen.getByText("1 EUR =")).toBeInTheDocument();
    expect(screen.getByText("7.2000 CNY")).toBeInTheDocument();
  });

  test("hides exchange rate information when showExchangeRates is false", () => {
    render(<CurrencyChart data={mockData} showExchangeRates={false} />);

    expect(screen.queryByText("汇率信息")).not.toBeInTheDocument();
  });

  test("handles empty data gracefully", () => {
    render(<CurrencyChart data={[]} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual([]);
    expect(chartData.datasets[0].data).toEqual([]);
  });

  test("handles missing exchange rates", () => {
    const dataWithoutRates = [
      { currency: "CNY", amount: 1000 },
      { currency: "USD", amount: 500 },
    ];

    render(<CurrencyChart data={dataWithoutRates} />);

    // 应该使用默认汇率1
    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.datasets[0].data).toEqual([1000, 500]); // 按原始金额排序
  });

  test("renders as bar chart when type is bar", () => {
    render(<CurrencyChart data={mockData} type="bar" />);

    expect(screen.getByTestId("chart")).toHaveAttribute("data-type", "bar");
  });

  test("configures scales correctly for bar charts", () => {
    render(<CurrencyChart data={mockData} type="bar" baseCurrency="CNY" />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.scales).toBeDefined();
    expect(options.scales.y.beginAtZero).toBe(true);
    expect(options.scales.y.title.text).toContain("CNY");
  });

  test("configures horizontal bar chart correctly", () => {
    render(<CurrencyChart data={mockData} type="horizontalBar" />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.indexAxis).toBe("y");
  });

  test("shows loading state", () => {
    render(<CurrencyChart data={mockData} loading={true} />);

    expect(screen.getByText("加载图表中...")).toBeInTheDocument();
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });

  test("shows error state", () => {
    const errorMessage = "数据加载失败";
    render(<CurrencyChart data={mockData} error={errorMessage} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });

  test("applies custom className", () => {
    const customClass = "custom-currency-chart";
    render(<CurrencyChart data={mockData} className={customClass} />);

    const container = screen.getByTestId("chart").closest("div").closest("div");
    expect(container).toHaveClass(customClass);
  });

  test("calculates main currency percentage correctly", () => {
    render(<CurrencyChart data={mockData} baseCurrency="CNY" />);

    // USD转换后金额3250，总金额6410
    // 百分比 = (3250 / 6410) * 100 ≈ 50.7%
    expect(screen.getByText(/50\.7%/)).toBeInTheDocument();
  });

  test("groups currencies by currency code", () => {
    const duplicateData = [
      { currency: "USD", amount: 100, exchangeRate: 6.5 },
      { currency: "USD", amount: 200, exchangeRate: 6.5 },
      { currency: "EUR", amount: 150, exchangeRate: 7.2 },
    ];

    render(<CurrencyChart data={duplicateData} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toHaveLength(2); // USD和EUR
    // USD总金额应该是300 * 6.5 = 1950
    expect(chartData.datasets[0].data[0]).toBe(1950);
  });
});
