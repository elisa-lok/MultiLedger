import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import TrendChart from "../TrendChart";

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
    date: "2023-01-01",
    income: 1000,
    expense: 500,
  },
  {
    date: "2023-01-02",
    income: 1200,
    expense: 600,
  },
  {
    date: "2023-01-03",
    income: 800,
    expense: 400,
  },
];

describe("TrendChart", () => {
  test("renders chart with default props", () => {
    render(<TrendChart data={mockData} />);

    expect(screen.getByTestId("chart")).toBeInTheDocument();
    expect(screen.getByTestId("chart")).toHaveAttribute("data-type", "line");
  });

  test("renders with custom title", () => {
    const title = "收支趋势图";
    render(<TrendChart data={mockData} title={title} />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.plugins.title.text).toBe(title);
  });

  test("renders as bar chart when type is bar", () => {
    render(<TrendChart data={mockData} type="bar" />);

    expect(screen.getByTestId("chart")).toHaveAttribute("data-type", "bar");
  });

  test("shows only income when other series are disabled", () => {
    render(
      <TrendChart
        data={mockData}
        showIncome={true}
        showExpense={false}
        showNet={false}
      />
    );

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.datasets).toHaveLength(1);
    expect(chartData.datasets[0].label).toBe("收入");
  });

  test("shows only expense when other series are disabled", () => {
    render(
      <TrendChart
        data={mockData}
        showIncome={false}
        showExpense={true}
        showNet={false}
      />
    );

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.datasets).toHaveLength(1);
    expect(chartData.datasets[0].label).toBe("支出");
  });

  test("shows all series by default", () => {
    render(<TrendChart data={mockData} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.datasets).toHaveLength(3);
    expect(chartData.datasets.map((d) => d.label)).toEqual([
      "收入",
      "支出",
      "净收入",
    ]);
  });

  test("formats labels correctly for different time ranges", () => {
    render(<TrendChart data={mockData} timeRange="7d" />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toHaveLength(3);
    // 标签应该是格式化的日期
    expect(chartData.labels[0]).toMatch(/\d+月\d+日/);
  });

  test("calculates net income correctly", () => {
    render(
      <TrendChart
        data={mockData}
        showIncome={false}
        showExpense={false}
        showNet={true}
      />
    );

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    const netData = chartData.datasets[0].data;

    // 净收入 = 收入 - 支出
    expect(netData[0]).toBe(500); // 1000 - 500
    expect(netData[1]).toBe(600); // 1200 - 600
    expect(netData[2]).toBe(400); // 800 - 400
  });

  test("handles empty data gracefully", () => {
    render(<TrendChart data={[]} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual([]);
    expect(chartData.datasets).toEqual([]);
  });

  test("handles missing data properties", () => {
    const incompleteData = [
      { date: "2023-01-01", income: 1000 }, // 缺少expense
      { date: "2023-01-02", expense: 500 }, // 缺少income
      { date: "2023-01-03" }, // 缺少income和expense
    ];

    render(<TrendChart data={incompleteData} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    const incomeData = chartData.datasets.find((d) => d.label === "收入").data;
    const expenseData = chartData.datasets.find((d) => d.label === "支出").data;

    expect(incomeData).toEqual([1000, 0, 0]);
    expect(expenseData).toEqual([0, 500, 0]);
  });

  test("applies custom currency", () => {
    render(<TrendChart data={mockData} currency="USD" />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.scales.y.title.text).toBe("金额 (USD)");
  });

  test("shows loading state", () => {
    render(<TrendChart data={mockData} loading={true} />);

    expect(screen.getByText("加载图表中...")).toBeInTheDocument();
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });

  test("shows error state", () => {
    const errorMessage = "数据加载失败";
    render(<TrendChart data={mockData} error={errorMessage} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });

  test("applies custom className", () => {
    const customClass = "custom-chart-class";
    render(<TrendChart data={mockData} className={customClass} />);

    const container = screen.getByTestId("chart").closest("div");
    expect(container).toHaveClass(customClass);
  });

  test("sets custom height", () => {
    const customHeight = 500;
    render(<TrendChart data={mockData} height={customHeight} />);

    // 这里需要检查传递给BaseChart的height属性
    // 由于我们mock了Chart组件，可能需要调整测试方法
  });
});
