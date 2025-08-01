import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import TransactionFilter from "../TransactionFilter";

// Mock fetch
global.fetch = jest.fn();

const mockAccounts = [
  { id: "1", name: "支票账户", is_active: true },
  { id: "2", name: "储蓄账户", is_active: true },
];

const initialFilters = {
  type: "",
  category: "",
  currency: "",
  account_id: "",
  start_date: "",
  end_date: "",
  min_amount: "",
  max_amount: "",
  description: "",
};

describe("TransactionFilter", () => {
  const mockOnFiltersChange = jest.fn();

  beforeEach(() => {
    mockOnFiltersChange.mockClear();
    fetch.mockClear();
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: mockAccounts }),
    });
  });

  test("renders filter fields correctly", async () => {
    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    expect(screen.getByText("筛选条件")).toBeInTheDocument();
    expect(screen.getByLabelText("交易类型")).toBeInTheDocument();
    expect(screen.getByLabelText("分类")).toBeInTheDocument();
    expect(screen.getByLabelText("账户")).toBeInTheDocument();
    expect(screen.getByLabelText("货币")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/accounts");
    });
  });

  test("shows active filters count", () => {
    const filtersWithValues = {
      ...initialFilters,
      type: "income",
      category: "工资",
    };

    render(
      <TransactionFilter
        filters={filtersWithValues}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    expect(screen.getByText("2 个筛选条件")).toBeInTheDocument();
  });

  test("expands and collapses advanced filters", () => {
    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const expandButton = screen.getByText("展开");
    fireEvent.click(expandButton);

    expect(screen.getByLabelText("开始日期")).toBeInTheDocument();
    expect(screen.getByLabelText("结束日期")).toBeInTheDocument();
    expect(screen.getByLabelText("最小金额")).toBeInTheDocument();
    expect(screen.getByLabelText("最大金额")).toBeInTheDocument();
    expect(screen.getByLabelText("描述搜索")).toBeInTheDocument();

    const collapseButton = screen.getByText("收起");
    fireEvent.click(collapseButton);

    expect(screen.queryByLabelText("开始日期")).not.toBeInTheDocument();
  });

  test("applies quick date filters", () => {
    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const todayButton = screen.getByText("今天");
    fireEvent.click(todayButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({
        start_date: expect.any(String),
        end_date: expect.any(String),
      })
    );
  });

  test("clears all filters", () => {
    const filtersWithValues = {
      ...initialFilters,
      type: "income",
      category: "工资",
      currency: "CNY",
    };

    render(
      <TransactionFilter
        filters={filtersWithValues}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const clearButton = screen.getByText("清除筛选");
    fireEvent.click(clearButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith(initialFilters);
  });

  test("updates filters when form fields change", () => {
    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const typeSelect = screen.getByLabelText("交易类型");
    fireEvent.change(typeSelect, { target: { value: "income" } });

    // 筛选器应该更新本地状态，但不会立即调用回调
    expect(typeSelect.value).toBe("income");
  });

  test("applies filters when apply button is clicked in expanded mode", () => {
    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    // 展开高级筛选
    const expandButton = screen.getByText("展开");
    fireEvent.click(expandButton);

    // 修改筛选条件
    const typeSelect = screen.getByLabelText("交易类型");
    fireEvent.change(typeSelect, { target: { value: "expense" } });

    const minAmountInput = screen.getByLabelText("最小金额");
    fireEvent.change(minAmountInput, { target: { value: "100" } });

    // 点击应用筛选
    const applyButton = screen.getByText("应用筛选");
    fireEvent.click(applyButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "expense",
        min_amount: "100",
      })
    );
  });

  test("shows filter summary when filters are active", () => {
    const filtersWithValues = {
      ...initialFilters,
      type: "income",
      category: "工资",
      currency: "CNY",
    };

    render(
      <TransactionFilter
        filters={filtersWithValues}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    expect(screen.getByText(/当前筛选:/)).toBeInTheDocument();
    expect(screen.getByText(/类型: 收入/)).toBeInTheDocument();
    expect(screen.getByText(/分类: 工资/)).toBeInTheDocument();
    expect(screen.getByText(/货币: CNY/)).toBeInTheDocument();
  });

  test("highlights active quick date filter", () => {
    const today = new Date().toISOString().split("T")[0];
    const filtersWithDate = {
      ...initialFilters,
      start_date: today,
      end_date: today,
    };

    render(
      <TransactionFilter
        filters={filtersWithDate}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const todayButton = screen.getByText("今天");
    expect(todayButton).toHaveClass(
      "bg-blue-50",
      "border-blue-300",
      "text-blue-700"
    );
  });

  test("loads and displays account options", async () => {
    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/accounts");
    });

    const accountSelect = screen.getByLabelText("账户");
    expect(accountSelect).toBeInTheDocument();

    // 检查是否有账户选项（这需要根据实际的Select组件实现来调整）
    // 由于我们使用的是自定义Select组件，可能需要不同的测试方法
  });

  test("handles API error gracefully", async () => {
    fetch.mockRejectedValueOnce(new Error("API Error"));

    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        "获取账户列表失败:",
        expect.any(Error)
      );
    });

    consoleSpy.mockRestore();
  });

  test("updates local filters when props change", () => {
    const { rerender } = render(
      <TransactionFilter
        filters={initialFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const newFilters = {
      ...initialFilters,
      type: "expense",
    };

    rerender(
      <TransactionFilter
        filters={newFilters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const typeSelect = screen.getByLabelText("交易类型");
    expect(typeSelect.value).toBe("expense");
  });
});
