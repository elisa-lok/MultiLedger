import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import CategoryChart from "../CategoryChart";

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
    name: "餐饮",
    amount: 1000,
    count: 10,
  },
  {
    name: "交通",
    amount: 500,
    count: 5,
  },
  {
    name: "购物",
    amount: 800,
    count: 8,
  },
  {
    name: "娱乐",
    amount: 300,
    count: 3,
  },
];

describe("CategoryChart", () => {
  test("renders chart with default props", () => {
    render(<CategoryChart data={mockData} />);

    expect(screen.getByTestId("chart")).toBeInTheDocument();
    expect(screen.getByTestId("chart")).toHaveAttribute(
      "data-type",
      "doughnut"
    );
  });

  test("renders with custom title", () => {
    const title = "支出分类统计";
    render(<CategoryChart data={mockData} title={title} />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.plugins.title.text).toBe(title);
  });

  test("renders as pie chart when type is pie", () => {
    render(<CategoryChart data={mockData} type="pie" />);

    expect(screen.getByTestId("chart")).toHaveAttribute("data-type", "pie");
  });

  test("renders as bar chart when type is bar", () => {
    render(<CategoryChart data={mockData} type="bar" />);

    expect(screen.getByTestId("chart")).toHaveAttribute("data-type", "bar");
  });

  test("displays statistics correctly", () => {
    render(<CategoryChart data={mockData} />);

    // 总金额 = 1000 + 500 + 800 + 300 = 2600
    expect(screen.getByText("¥2,600.00")).toBeInTheDocument();

    // 总笔数 = 10 + 5 + 8 + 3 = 26
    expect(screen.getByText("26")).toBeInTheDocument();

    // 分类数量 = 4
    expect(screen.getByText("4")).toBeInTheDocument();

    // 平均金额 = 2600 / 26 = 100
    expect(screen.getByText("¥100.00")).toBeInTheDocument();
  });

  test("sorts data by amount in descending order", () => {
    render(<CategoryChart data={mockData} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual(["餐饮", "购物", "交通", "娱乐"]);
    expect(chartData.datasets[0].data).toEqual([1000, 800, 500, 300]);
  });

  test('groups small categories into "其他" when maxCategories is exceeded', () => {
    render(
      <CategoryChart data={mockData} maxCategories={3} showOthers={true} />
    );

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual(["餐饮", "购物", "其他"]);
    expect(chartData.datasets[0].data).toEqual([1000, 800, 800]); // 500 + 300 = 800
  });

  test("does not group categories when showOthers is false", () => {
    render(
      <CategoryChart data={mockData} maxCategories={3} showOthers={false} />
    );

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual(["餐饮", "购物", "交通", "娱乐"]);
  });

  test("handles empty data gracefully", () => {
    render(<CategoryChart data={[]} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual([]);
    expect(chartData.datasets[0].data).toEqual([]);
  });

  test("handles missing data properties", () => {
    const incompleteData = [
      { name: "餐饮", amount: 1000 }, // 缺少count
      { name: "交通" }, // 缺少amount和count
      { amount: 500, count: 5 }, // 缺少name
    ];

    render(<CategoryChart data={incompleteData} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    expect(chartData.labels).toEqual(["餐饮", "未知", "交通"]);
    expect(chartData.datasets[0].data).toEqual([1000, 500, 0]);
  });

  test("generates different colors for each category", () => {
    render(<CategoryChart data={mockData} />);

    const chartData = JSON.parse(screen.getByTestId("chart-data").textContent);
    const colors = chartData.datasets[0].backgroundColor;

    expect(colors).toHaveLength(4);
    expect(new Set(colors).size).toBe(4); // 所有颜色都不同
  });

  test("applies custom currency", () => {
    render(<CategoryChart data={mockData} currency="USD" />);

    // 检查统计信息中的货币格式
    expect(screen.getByText("$2,600.00")).toBeInTheDocument();
  });

  test("shows loading state", () => {
    render(<CategoryChart data={mockData} loading={true} />);

    expect(screen.getByText("加载图表中...")).toBeInTheDocument();
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });

  test("shows error state", () => {
    const errorMessage = "数据加载失败";
    render(<CategoryChart data={mockData} error={errorMessage} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.queryByTestId("chart")).not.toBeInTheDocument();
  });

  test("configures legend correctly for pie/doughnut charts", () => {
    render(<CategoryChart data={mockData} type="doughnut" />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.plugins.legend.display).toBe(true);
    expect(options.plugins.legend.position).toBe("right");
  });

  test("configures scales correctly for bar charts", () => {
    render(<CategoryChart data={mockData} type="bar" />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.scales).toBeDefined();
    expect(options.scales.y.beginAtZero).toBe(true);
  });

  test("configures horizontal bar chart correctly", () => {
    render(<CategoryChart data={mockData} type="horizontalBar" />);

    const options = JSON.parse(screen.getByTestId("chart-options").textContent);
    expect(options.indexAxis).toBe("y");
  });

  test("applies custom className", () => {
    const customClass = "custom-category-chart";
    render(<CategoryChart data={mockData} className={customClass} />);

    const container = screen.getByTestId("chart").closest("div").closest("div");
    expect(container).toHaveClass(customClass);
  });

  test("calculates statistics with zero values correctly", () => {
    const dataWithZeros = [
      { name: "餐饮", amount: 0, count: 0 },
      { name: "交通", amount: 100, count: 1 },
    ];

    render(<CategoryChart data={dataWithZeros} />);

    expect(screen.getByText("¥100.00")).toBeInTheDocument(); // 总金额
    expect(screen.getByText("1")).toBeInTheDocument(); // 总笔数
    expect(screen.getByText("2")).toBeInTheDocument(); // 分类数量
  });
});
