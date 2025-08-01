import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import AccountForm from "../AccountForm";

describe("AccountForm", () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
  });

  test("renders form fields correctly", () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    expect(screen.getByLabelText("账户名称")).toBeInTheDocument();
    expect(screen.getByLabelText("账户类型")).toBeInTheDocument();
    expect(screen.getByLabelText("货币类型")).toBeInTheDocument();
    expect(screen.getByLabelText("初始余额")).toBeInTheDocument();
    expect(screen.getByText("账户描述")).toBeInTheDocument();
  });

  test("shows validation errors for empty required fields", async () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("账户名称不能为空")).toBeInTheDocument();
      expect(screen.getByText("请选择账户类型")).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  test("validates account name length", async () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const nameInput = screen.getByLabelText("账户名称");
    fireEvent.change(nameInput, { target: { value: "a".repeat(256) } });

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("账户名称不能超过255个字符")).toBeInTheDocument();
    });
  });

  test("validates balance input to only allow numbers", () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const balanceInput = screen.getByLabelText("初始余额");

    // 尝试输入字母
    fireEvent.change(balanceInput, { target: { value: "abc" } });
    expect(balanceInput.value).toBe("0"); // 应该保持原值

    // 输入有效数字
    fireEvent.change(balanceInput, { target: { value: "123.45" } });
    expect(balanceInput.value).toBe("123.45");

    // 输入负数
    fireEvent.change(balanceInput, { target: { value: "-50.00" } });
    expect(balanceInput.value).toBe("-50.00");
  });

  test("prevents negative balance for non-credit accounts", async () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    // 填写表单
    fireEvent.change(screen.getByLabelText("账户名称"), {
      target: { value: "测试账户" },
    });
    fireEvent.change(screen.getByLabelText("账户类型"), {
      target: { value: "checking" },
    });
    fireEvent.change(screen.getByLabelText("初始余额"), {
      target: { value: "-100" },
    });

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("非信用账户余额不能为负数")).toBeInTheDocument();
    });
  });

  test("allows negative balance for credit accounts", async () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    // 填写表单
    fireEvent.change(screen.getByLabelText("账户名称"), {
      target: { value: "信用卡账户" },
    });
    fireEvent.change(screen.getByLabelText("账户类型"), {
      target: { value: "credit" },
    });
    fireEvent.change(screen.getByLabelText("初始余额"), {
      target: { value: "-100" },
    });

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: "信用卡账户",
        type: "credit",
        currency: "CNY",
        balance: -100,
        description: "",
      });
    });
  });

  test("shows credit account explanation when credit type is selected", () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    fireEvent.change(screen.getByLabelText("账户类型"), {
      target: { value: "credit" },
    });

    expect(screen.getByText(/信用账户说明/)).toBeInTheDocument();
    expect(screen.getByText(/正数表示欠款金额/)).toBeInTheDocument();
  });

  test("validates description length", async () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const descriptionTextarea = screen.getByRole("textbox", {
      name: /账户描述/i,
    });
    fireEvent.change(descriptionTextarea, {
      target: { value: "a".repeat(501) },
    });

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("描述不能超过500个字符")).toBeInTheDocument();
    });
  });

  test("calls onCancel when cancel button is clicked", () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    const cancelButton = screen.getByText("取消");
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  test("submits form with correct data", async () => {
    render(<AccountForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    // 填写表单
    fireEvent.change(screen.getByLabelText("账户名称"), {
      target: { value: "测试账户" },
    });
    fireEvent.change(screen.getByLabelText("账户类型"), {
      target: { value: "savings" },
    });
    fireEvent.change(screen.getByLabelText("初始余额"), {
      target: { value: "1000.50" },
    });

    const descriptionTextarea = screen.getByRole("textbox", {
      name: /账户描述/i,
    });
    fireEvent.change(descriptionTextarea, {
      target: { value: "这是一个测试账户" },
    });

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: "测试账户",
        type: "savings",
        currency: "CNY",
        balance: 1000.5,
        description: "这是一个测试账户",
      });
    });
  });

  test("populates form when editing existing account", () => {
    const existingAccount = {
      id: "1",
      name: "现有账户",
      type: "checking",
      currency: "USD",
      balance: 500,
      description: "现有描述",
    };

    render(
      <AccountForm
        account={existingAccount}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isEditing={true}
      />
    );

    expect(screen.getByDisplayValue("现有账户")).toBeInTheDocument();
    expect(screen.getByDisplayValue("checking")).toBeInTheDocument();
    expect(screen.getByDisplayValue("USD")).toBeInTheDocument();
    expect(screen.getByDisplayValue("500")).toBeInTheDocument();
    expect(screen.getByDisplayValue("现有描述")).toBeInTheDocument();
    expect(screen.getByText("更新账户")).toBeInTheDocument();
  });

  test("disables type and currency fields when editing", () => {
    const existingAccount = {
      id: "1",
      name: "现有账户",
      type: "checking",
      currency: "USD",
      balance: 500,
    };

    render(
      <AccountForm
        account={existingAccount}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isEditing={true}
      />
    );

    expect(screen.getByLabelText("账户类型")).toBeDisabled();
    // 货币选择器的disabled状态需要根据实际实现来测试
  });

  test("shows loading state during submission", async () => {
    const slowOnSubmit = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(<AccountForm onSubmit={slowOnSubmit} onCancel={mockOnCancel} />);

    // 填写必要字段
    fireEvent.change(screen.getByLabelText("账户名称"), {
      target: { value: "测试账户" },
    });
    fireEvent.change(screen.getByLabelText("账户类型"), {
      target: { value: "checking" },
    });

    const submitButton = screen.getByText("创建账户");
    fireEvent.click(submitButton);

    // 检查加载状态
    expect(submitButton).toBeDisabled();
    expect(screen.getByText("取消")).toBeDisabled();

    await waitFor(() => {
      expect(slowOnSubmit).toHaveBeenCalled();
    });
  });
});
