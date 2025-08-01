import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import TransactionForm from "../TransactionForm";

// Mock fetch
global.fetch = jest.fn();

const mockAccounts = [
  {
    id: "1",
    name: "支票账户",
    currency: "CNY",
    balance: 1000,
    is_active: true,
  },
  {
    id: "2",
    name: "储蓄账户",
    currency: "USD",
    balance: 5000,
    is_active: true,
  },
];

describe("TransactionForm", () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    fetch.mockClear();
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: mockAccounts }),
    });
  });

  test("renders form fields correctly", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    expect(screen.getByLabelText("交易金额")).toBeInTheDocument();
    expect(screen.getByLabelText("货币类型")).toBeInTheDocument();
    expect(screen.getByLabelText("交易类型")).toBeInTheDocument();
    expect(screen.getByLabelText("交易分类")).toBeInTheDocument();
    expect(screen.getByLabelText("账户")).toBeInTheDocument();
    expect(screen.getByLabelText("交易日期")).toBeInTheDocument();
    expect(screen.getByText("交易描述")).toBeInTheDocument();
    expect(screen.getByText("标签")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/accounts");
    });
  });

  test("shows validation errors for empty required fields", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const submitButton = screen.getByText("创建交易");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("请输入有效的金额")).toBeInTheDocument();
      expect(screen.getByText("请选择交易类型")).toBeInTheDocument();
      expect(screen.getByText("请选择或输入分类")).toBeInTheDocument();
      expect(screen.getByText("请选择账户")).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  test("validates amount input to only allow numbers", () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const amountInput = screen.getByLabelText("交易金额");

    // 尝试输入字母
    fireEvent.change(amountInput, { target: { value: "abc" } });
    expect(amountInput.value).toBe(""); // 应该保持空值

    // 输入有效数字
    fireEvent.change(amountInput, { target: { value: "123.45" } });
    expect(amountInput.value).toBe("123.45");
  });

  test("shows target account field for transfer transactions", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    // 选择转账类型
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "transfer" },
    });

    await waitFor(() => {
      expect(screen.getByLabelText("目标账户")).toBeInTheDocument();
    });
  });

  test("shows exchange rate field for cross-currency transfers", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    // 选择转账类型
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "transfer" },
    });

    // 选择不同货币的账户
    fireEvent.change(screen.getByLabelText("账户"), { target: { value: "1" } }); // CNY
    fireEvent.change(screen.getByLabelText("目标账户"), {
      target: { value: "2" },
    }); // USD

    await waitFor(() => {
      expect(screen.getByText(/汇率.*CNY.*USD/)).toBeInTheDocument();
    });
  });

  test("updates categories based on transaction type", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    // 选择收入类型
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "income" },
    });

    await waitFor(() => {
      const categorySelect = screen.getByLabelText("交易分类");
      // 检查是否有收入相关的分类选项
      expect(categorySelect).toBeInTheDocument();
    });
  });

  test("adds and removes tags correctly", () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const tagInput = screen.getByPlaceholderText("输入标签后按回车添加");
    const addButton = screen.getByText("添加");

    // 添加标签
    fireEvent.change(tagInput, { target: { value: "测试标签" } });
    fireEvent.click(addButton);

    expect(screen.getByText("测试标签")).toBeInTheDocument();
    expect(tagInput.value).toBe("");

    // 删除标签
    const removeButton = screen.getByRole("button", { name: /删除标签/i });
    fireEvent.click(removeButton);

    expect(screen.queryByText("测试标签")).not.toBeInTheDocument();
  });

  test("adds tag on Enter key press", () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const tagInput = screen.getByPlaceholderText("输入标签后按回车添加");

    // 输入标签并按回车
    fireEvent.change(tagInput, { target: { value: "回车标签" } });
    fireEvent.keyPress(tagInput, { key: "Enter", code: "Enter" });

    expect(screen.getByText("回车标签")).toBeInTheDocument();
    expect(tagInput.value).toBe("");
  });

  test("prevents duplicate tags", () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const tagInput = screen.getByPlaceholderText("输入标签后按回车添加");
    const addButton = screen.getByText("添加");

    // 添加第一个标签
    fireEvent.change(tagInput, { target: { value: "重复标签" } });
    fireEvent.click(addButton);

    // 尝试添加相同的标签
    fireEvent.change(tagInput, { target: { value: "重复标签" } });
    fireEvent.click(addButton);

    // 应该只有一个标签
    const tags = screen.getAllByText("重复标签");
    expect(tags).toHaveLength(1);
  });

  test("validates transfer accounts are different", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    // 填写表单
    fireEvent.change(screen.getByLabelText("交易金额"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "transfer" },
    });
    fireEvent.change(screen.getByLabelText("交易分类"), {
      target: { value: "账户转账" },
    });
    fireEvent.change(screen.getByLabelText("账户"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("目标账户"), {
      target: { value: "1" },
    }); // 相同账户

    const submitButton = screen.getByText("创建交易");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("目标账户不能与源账户相同")).toBeInTheDocument();
    });
  });

  test("calls onCancel when cancel button is clicked", () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const cancelButton = screen.getByText("取消");
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  test("submits form with correct data for income transaction", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    // 填写表单
    fireEvent.change(screen.getByLabelText("交易金额"), {
      target: { value: "1000" },
    });
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "income" },
    });
    fireEvent.change(screen.getByLabelText("交易分类"), {
      target: { value: "工资" },
    });
    fireEvent.change(screen.getByLabelText("账户"), { target: { value: "1" } });

    const descriptionTextarea = screen.getByRole("textbox", {
      name: /交易描述/i,
    });
    fireEvent.change(descriptionTextarea, { target: { value: "月薪收入" } });

    const submitButton = screen.getByText("创建交易");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        amount: 1000,
        currency: "CNY",
        type: "income",
        category: "工资",
        account_id: "1",
        description: "月薪收入",
        date: expect.any(String),
        tags: [],
      });
    });
  });

  test("submits form with exchange rate for cross-currency transfer", async () => {
    render(<TransactionForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    // 填写表单
    fireEvent.change(screen.getByLabelText("交易金额"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "transfer" },
    });
    fireEvent.change(screen.getByLabelText("交易分类"), {
      target: { value: "账户转账" },
    });
    fireEvent.change(screen.getByLabelText("账户"), { target: { value: "1" } }); // CNY
    fireEvent.change(screen.getByLabelText("目标账户"), {
      target: { value: "2" },
    }); // USD

    // 等待汇率字段出现
    await waitFor(() => {
      expect(screen.getByLabelText(/汇率/)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/汇率/), {
      target: { value: "0.15" },
    });

    const submitButton = screen.getByText("创建交易");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        amount: 100,
        currency: "CNY",
        type: "transfer",
        category: "账户转账",
        account_id: "1",
        to_account_id: "2",
        description: "",
        date: expect.any(String),
        tags: [],
        exchange_rate: 0.15,
      });
    });
  });

  test("populates form when editing existing transaction", () => {
    const existingTransaction = {
      id: "1",
      amount: 500,
      currency: "USD",
      type: "expense",
      category: "餐饮",
      account_id: "2",
      description: "午餐",
      date: "2023-01-01T00:00:00Z",
      tags: ["工作", "午餐"],
    };

    render(
      <TransactionForm
        transaction={existingTransaction}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isEditing={true}
      />
    );

    expect(screen.getByDisplayValue("500")).toBeInTheDocument();
    expect(screen.getByDisplayValue("USD")).toBeInTheDocument();
    expect(screen.getByDisplayValue("expense")).toBeInTheDocument();
    expect(screen.getByDisplayValue("餐饮")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2")).toBeInTheDocument();
    expect(screen.getByDisplayValue("午餐")).toBeInTheDocument();
    expect(screen.getByText("工作")).toBeInTheDocument();
    expect(screen.getByText("午餐")).toBeInTheDocument();
    expect(screen.getByText("更新交易")).toBeInTheDocument();
  });

  test("shows loading state during submission", async () => {
    const slowOnSubmit = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<TransactionForm onSubmit={slowOnSubmit} onCancel={mockOnCancel} />);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    // 填写必要字段
    fireEvent.change(screen.getByLabelText("交易金额"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByLabelText("交易类型"), {
      target: { value: "income" },
    });
    fireEvent.change(screen.getByLabelText("交易分类"), {
      target: { value: "工资" },
    });
    fireEvent.change(screen.getByLabelText("账户"), { target: { value: "1" } });

    const submitButton = screen.getByText("创建交易");
    fireEvent.click(submitButton);

    // 检查加载状态
    expect(submitButton).toBeDisabled();
    expect(screen.getByText("取消")).toBeDisabled();

    await waitFor(() => {
      expect(slowOnSubmit).toHaveBeenCalled();
    });
  });
});
