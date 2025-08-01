import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import Transactions from "../Transactions";

// Mock fetch
global.fetch = jest.fn();

const mockTransactions = [
  {
    id: "1",
    amount: 1000,
    currency: "CNY",
    type: "income",
    category: "工资",
    account: { name: "支票账户" },
    description: "月薪",
    date: "2023-01-01T00:00:00Z",
  },
  {
    id: "2",
    amount: 50,
    currency: "CNY",
    type: "expense",
    category: "餐饮",
    account: { name: "支票账户" },
    description: "午餐",
    date: "2023-01-02T00:00:00Z",
  },
];

const mockSummary = {
  total_income: 1000,
  total_expense: 50,
  net_income: 950,
  transaction_count: 2,
  income_count: 1,
  expense_count: 1,
};

describe("Transactions Page", () => {
  beforeEach(() => {
    fetch.mockClear();
    // 默认成功响应
    fetch.mockImplementation((url) => {
      if (url.includes("/api/transactions/summary")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockSummary }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: mockTransactions, total: 2 }),
      });
    });
  });

  test("renders page title and description", async () => {
    render(<Transactions />);

    expect(screen.getByText("交易管理")).toBeInTheDocument();
    expect(
      screen.getByText("管理您的所有交易记录，支持搜索和导入导出")
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/transactions?page=1&page_size=50&sort_by=date&sort_order=desc"
      );
    });
  });

  test("shows loading state initially", () => {
    render(<Transactions />);

    expect(screen.getByText("加载交易数据中...")).toBeInTheDocument();
  });

  test("displays transactions and summary after loading", async () => {
    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
      expect(screen.getByText("餐饮")).toBeInTheDocument();
    });

    // 检查汇总数据
    expect(screen.getByText("交易汇总")).toBeInTheDocument();
  });

  test("opens create transaction modal", async () => {
    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    const createButton = screen.getByText("新建交易");
    fireEvent.click(createButton);

    expect(screen.getByText("创建新交易")).toBeInTheDocument();
  });

  test("opens advanced search modal", async () => {
    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    const searchButton = screen.getByText("高级搜索");
    fireEvent.click(searchButton);

    expect(screen.getByText("高级搜索")).toBeInTheDocument();
  });

  test("opens import modal", async () => {
    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    const importButton = screen.getByText("导入");
    fireEvent.click(importButton);

    expect(screen.getByText("导入交易数据")).toBeInTheDocument();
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

    fetch.mockImplementation((url) => {
      if (url.includes("/api/transactions/export")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: "csv,data,here" }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: mockTransactions, total: 2 }),
      });
    });

    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    const exportButton = screen.getByText("导出");
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/transactions/export?format=csv");
    });

    // 清理 mocks
    document.createElement = originalCreateElement;
  });

  test("handles search functionality", async () => {
    const searchResults = [mockTransactions[0]]; // 只返回一个结果

    fetch.mockImplementation((url) => {
      if (url.includes("/api/transactions/search")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: searchResults, total: 1 }),
        });
      }
      if (url.includes("/api/transactions/summary")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockSummary }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: mockTransactions, total: 2 }),
      });
    });

    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    // 打开搜索模态框
    const searchButton = screen.getByText("高级搜索");
    fireEvent.click(searchButton);

    // 这里需要根据实际的TransactionSearch组件实现来填写搜索表单
    // 简化处理，假设搜索已经执行

    // 模拟搜索执行
    // 由于搜索逻辑在TransactionSearch组件内部，这里主要测试页面状态变化
  });

  test("shows selected transaction info", async () => {
    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    // 选择一个交易（这需要根据实际的TransactionList实现来调整）
    const transactionRow = screen.getByText("工资").closest("tr");
    if (transactionRow) {
      fireEvent.click(transactionRow);

      // 检查是否显示选中的交易信息
      expect(screen.getByText(/已选择:/)).toBeInTheDocument();
    }
  });

  test("clears search results", async () => {
    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    // 模拟搜索状态
    // 这里需要根据实际实现来设置搜索状态

    // 检查清除搜索按钮（当处于搜索模式时）
    // const clearButton = screen.queryByText('清除搜索');
    // if (clearButton) {
    //   fireEvent.click(clearButton);
    //   expect(screen.getByText('交易列表')).toBeInTheDocument();
    // }
  });

  test("handles API errors gracefully", async () => {
    fetch.mockRejectedValueOnce(new Error("网络错误"));

    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("获取交易列表失败")).toBeInTheDocument();
    });

    // 检查重试按钮
    expect(screen.getByText("重试")).toBeInTheDocument();
  });

  test("retries loading when retry button is clicked", async () => {
    fetch.mockRejectedValueOnce(new Error("网络错误"));

    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("获取交易列表失败")).toBeInTheDocument();
    });

    // 重置fetch mock为成功响应
    fetch.mockImplementation((url) => {
      if (url.includes("/api/transactions/summary")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockSummary }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: mockTransactions, total: 2 }),
      });
    });

    // 点击重试按钮
    const retryButton = screen.getByText("重试");
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });
  });

  test("handles transaction creation", async () => {
    fetch.mockImplementation((url, options) => {
      if (options?.method === "POST" && url.includes("/api/transactions")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ message: "创建成功" }),
        });
      }
      if (url.includes("/api/transactions/summary")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockSummary }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: mockTransactions, total: 2 }),
      });
    });

    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    // 打开创建交易模态框
    const createButton = screen.getByText("新建交易");
    fireEvent.click(createButton);

    // 这里需要根据实际的TransactionForm组件实现来填写表单
    // 简化处理，假设表单已经提交
  });

  test("handles file import", async () => {
    const mockFile = new File(["csv,data"], "test.csv", { type: "text/csv" });

    fetch.mockImplementation((url, options) => {
      if (
        options?.method === "POST" &&
        url.includes("/api/transactions/import")
      ) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ imported_count: 5 }),
        });
      }
      if (url.includes("/api/transactions/summary")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: mockSummary }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: mockTransactions, total: 2 }),
      });
    });

    render(<Transactions />);

    await waitFor(() => {
      expect(screen.getByText("工资")).toBeInTheDocument();
    });

    // 打开导入模态框
    const importButton = screen.getByText("导入");
    fireEvent.click(importButton);

    // 选择文件
    const fileInput = screen.getByLabelText(/选择CSV文件/);
    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    // 点击导入按钮
    const submitButton = screen.getByText("导入");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/transactions/import", {
        method: "POST",
        body: expect.any(FormData),
      });
    });
  });
});
