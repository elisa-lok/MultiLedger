import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import TransactionSearch from "../TransactionSearch";

// Mock fetch
global.fetch = jest.fn();

const mockAccounts = [
  { id: "1", name: "支票账户", is_active: true },
  { id: "2", name: "储蓄账户", is_active: true },
];

describe("TransactionSearch", () => {
  const mockOnSearch = jest.fn();
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    mockOnSearch.mockClear();
    mockOnCancel.mockClear();
    fetch.mockClear();
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: mockAccounts }),
    });
  });

  test("renders search form correctly", async () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    expect(screen.getByLabelText("交易类型")).toBeInTheDocument();
    expect(screen.getByLabelText("分类")).toBeInTheDocument();
    expect(screen.getByLabelText("账户")).toBeInTheDocument();
    expect(screen.getByLabelText("货币")).toBeInTheDocument();
    expect(screen.getByLabelText("开始日期")).toBeInTheDocument();
    expect(screen.getByLabelText("结束日期")).toBeInTheDocument();
    expect(screen.getByLabelText("最小金额")).toBeInTheDocument();
    expect(screen.getByLabelText("最大金额")).toBeInTheDocument();
    expect(screen.getByLabelText("描述搜索")).toBeInTheDocument();
    expect(screen.getByLabelText("标签搜索")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/accounts");
    });
  });

  test("applies quick date ranges", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    const todayButton = screen.getByText("今天");
    fireEvent.click(todayButton);

    const startDateInput = screen.getByLabelText("开始日期");
    const endDateInput = screen.getByLabelText("结束日期");

    const today = new Date().toISOString().split("T")[0];
    expect(startDateInput.value).toBe(today);
    expect(endDateInput.value).toBe(today);
  });

  test("validates date range", async () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 设置无效的日期范围
    fireEvent.change(screen.getByLabelText("开始日期"), {
      target: { value: "2023-12-31" },
    });
    fireEvent.change(screen.getByLabelText("结束日期"), {
      target: { value: "2023-01-01" },
    });

    const searchButton = screen.getByText("搜索");
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText("结束日期不能早于开始日期")).toBeInTheDocument();
    });

    expect(mockOnSearch).not.toHaveBeenCalled();
  });

  test("validates amount range", async () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 设置无效的金额范围
    fireEvent.change(screen.getByLabelText("最小金额"), {
      target: { value: "1000" },
    });
    fireEvent.change(screen.getByLabelText("最大金额"), {
      target: { value: "100" },
    });

    const searchButton = screen.getByText("搜索");
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText("最大金额不能小于最小金额")).toBeInTheDocument();
    });

    expect(mockOnSearch).not.toHaveBeenCalled();
  });

  test("validates amount format", async () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 输入无效的金额格式
    fireEvent.change(screen.getByLabelText("最小金额"), {
      target: { value: "-100" },
    });

    const searchButton = screen.getByText("搜索");
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(screen.getByText("请输入有效的最小金额")).toBeInTheDocument();
    });
  });

  test("only allows numeric input for amount fields", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    const minAmountInput = screen.getByLabelText("最小金额");

    // 尝试输入字母
    fireEvent.change(minAmountInput, { target: { value: "abc" } });
    expect(minAmountInput.value).toBe(""); // 应该保持空值

    // 输入有效数字
    fireEvent.change(minAmountInput, { target: { value: "123.45" } });
    expect(minAmountInput.value).toBe("123.45");
  });

  test("resets form when reset button is clicked", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 填写一些搜索条件
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "income" },
    });
    fireEvent.change(screen.getByLabelText("最小金额"), {
      target: { value: "100" },
    });

    // 点击重置按钮
    const resetButton = screen.getByText("重置");
    fireEvent.click(resetButton);

    // 检查表单是否被重置
    expect(screen.getByLabelText("交易类型").value).toBe("");
    expect(screen.getByLabelText("最小金额").value).toBe("");
  });

  test("calls onCancel when cancel button is clicked", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    const cancelButton = screen.getByText("取消");
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  test("submits search with correct parameters", async () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 填写搜索条件
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "expense" },
    });
    fireEvent.change(screen.getByLabelText("分类"), {
      target: { value: "餐饮" },
    });
    fireEvent.change(screen.getByLabelText("最小金额"), {
      target: { value: "50" },
    });
    fireEvent.change(screen.getByLabelText("最大金额"), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText("描述搜索"), {
      target: { value: "午餐" },
    });

    const searchButton = screen.getByText("搜索");
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith({
        type: "expense",
        category: "餐饮",
        min_amount: "50",
        max_amount: "500",
        description: "午餐",
        sort_by: "date",
        sort_order: "desc",
      });
    });
  });

  test("filters out empty parameters when searching", async () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 只填写部分搜索条件
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "income" },
    });
    // 其他字段保持空值

    const searchButton = screen.getByText("搜索");
    fireEvent.click(searchButton);

    await waitFor(() => {
      expect(mockOnSearch).toHaveBeenCalledWith({
        type: "income",
        sort_by: "date",
        sort_order: "desc",
      });
    });
  });

  test("shows active parameters count", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    // 填写一些搜索条件
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "income" },
    });
    fireEvent.change(screen.getByLabelText("分类"), {
      target: { value: "工资" },
    });

    expect(screen.getByText(/2 个筛选条件已设置/)).toBeInTheDocument();
  });

  test("highlights active quick date filter", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    const todayButton = screen.getByText("今天");
    fireEvent.click(todayButton);

    expect(todayButton).toHaveClass(
      "bg-blue-50",
      "border-blue-300",
      "text-blue-700"
    );
  });

  test("initializes with provided search parameters", () => {
    const initialParams = {
      type: "expense",
      category: "餐饮",
      min_amount: "100",
    };

    render(
      <TransactionSearch
        onSearch={mockOnSearch}
        onCancel={mockOnCancel}
        initialSearchParams={initialParams}
      />
    );

    expect(screen.getByDisplayValue("expense")).toBeInTheDocument();
    expect(screen.getByDisplayValue("餐饮")).toBeInTheDocument();
    expect(screen.getByDisplayValue("100")).toBeInTheDocument();
  });

  test("shows loading state during search", async () => {
    const slowOnSearch = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(
      <TransactionSearch onSearch={slowOnSearch} onCancel={mockOnCancel} />
    );

    const searchButton = screen.getByText("搜索");
    fireEvent.click(searchButton);

    // 检查加载状态
    expect(searchButton).toBeDisabled();
    expect(screen.getByText("重置")).toBeDisabled();
    expect(screen.getByText("取消")).toBeDisabled();

    await waitFor(() => {
      expect(slowOnSearch).toHaveBeenCalled();
    });
  });

  test("displays search tips", () => {
    render(
      <TransactionSearch onSearch={mockOnSearch} onCancel={mockOnCancel} />
    );

    expect(screen.getByText("搜索提示")).toBeInTheDocument();
    expect(screen.getByText(/可以单独使用任一搜索条件/)).toBeInTheDocument();
    expect(screen.getByText(/描述搜索支持模糊匹配/)).toBeInTheDocument();
  });
});
