import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import TransferForm from "../TransferForm";

const mockAccounts = [
  {
    id: "1",
    name: "支票账户",
    type: "checking",
    currency: "CNY",
    balance: 1000,
    is_active: true,
  },
  {
    id: "2",
    name: "储蓄账户",
    type: "savings",
    currency: "CNY",
    balance: 5000,
    is_active: true,
  },
  {
    id: "3",
    name: "美元账户",
    type: "checking",
    currency: "USD",
    balance: 500,
    is_active: true,
  },
];

describe("TransferForm", () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
  });

  test("renders form fields correctly", () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByLabelText("转出账户")).toBeInTheDocument();
    expect(screen.getByLabelText("转入账户")).toBeInTheDocument();
    expect(screen.getByLabelText(/转账金额/)).toBeInTheDocument();
    expect(screen.getByText("转账描述")).toBeInTheDocument();
  });

  test("shows validation errors for empty required fields", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    const submitButton = screen.getByText("确认转账");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("请选择转出账户")).toBeInTheDocument();
      expect(screen.getByText("请选择转入账户")).toBeInTheDocument();
      expect(screen.getByText("请输入有效的转账金额")).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  test("prevents selecting same account for from and to", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 选择相同的账户
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "100" },
    });

    const submitButton = screen.getByText("确认转账");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText("转入账户不能与转出账户相同")
      ).toBeInTheDocument();
    });
  });

  test("validates amount input to only allow numbers", () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    const amountInput = screen.getByLabelText(/转账金额/);

    // 尝试输入字母
    fireEvent.change(amountInput, { target: { value: "abc" } });
    expect(amountInput.value).toBe(""); // 应该保持空值

    // 输入有效数字
    fireEvent.change(amountInput, { target: { value: "123.45" } });
    expect(amountInput.value).toBe("123.45");
  });

  test("shows balance warning when amount exceeds account balance", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 选择账户和超出余额的金额
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "2000" },
    }); // 超过1000余额

    const submitButton = screen.getByText("确认转账");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("转账金额不能超过账户余额")).toBeInTheDocument();
    });
  });

  test("shows exchange rate fields for different currencies", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 选择不同货币的账户
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    }); // CNY
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "3" },
    }); // USD

    await waitFor(() => {
      expect(screen.getByText("货币转换")).toBeInTheDocument();
      expect(screen.getByText(/从.*人民币.*转换到.*美元/)).toBeInTheDocument();
    });
  });

  test("calculates converted amount correctly", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 选择不同货币的账户
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    }); // CNY
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "3" },
    }); // USD
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "100" },
    });

    // 等待汇率字段出现
    await waitFor(() => {
      expect(screen.getByLabelText(/汇率/)).toBeInTheDocument();
    });

    // 输入汇率
    fireEvent.change(screen.getByLabelText(/汇率/), {
      target: { value: "0.15" },
    });

    await waitFor(() => {
      expect(screen.getByText(/转入金额预览.*\$15\.00/)).toBeInTheDocument();
    });
  });

  test("shows transfer summary when all fields are filled", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 填写表单
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "100" },
    });

    await waitFor(() => {
      expect(screen.getByText("转账摘要")).toBeInTheDocument();
      expect(screen.getByText("支票账户")).toBeInTheDocument();
      expect(screen.getByText("储蓄账户")).toBeInTheDocument();
    });
  });

  test("calls onCancel when cancel button is clicked", () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    const cancelButton = screen.getByText("取消");
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalled();
  });

  test("submits form with correct data for same currency transfer", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 填写表单
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "100" },
    });

    const descriptionTextarea = screen.getByRole("textbox", {
      name: /转账描述/i,
    });
    fireEvent.change(descriptionTextarea, { target: { value: "测试转账" } });

    const submitButton = screen.getByText("确认转账");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        from_account_id: "1",
        to_account_id: "2",
        amount: 100,
        description: "测试转账",
        exchange_rate: null,
      });
    });
  });

  test("submits form with exchange rate for different currency transfer", async () => {
    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 填写表单
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    }); // CNY
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "3" },
    }); // USD
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "100" },
    });

    // 等待汇率字段出现
    await waitFor(() => {
      expect(screen.getByLabelText(/汇率/)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/汇率/), {
      target: { value: "0.15" },
    });

    const submitButton = screen.getByText("确认转账");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        from_account_id: "1",
        to_account_id: "3",
        amount: 100,
        description: "",
        exchange_rate: 0.15,
      });
    });
  });

  test("initializes with provided initial accounts", () => {
    const initialFromAccount = mockAccounts[0];
    const initialToAccount = mockAccounts[1];

    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        initialFromAccount={initialFromAccount}
        initialToAccount={initialToAccount}
      />
    );

    expect(screen.getByDisplayValue("1")).toBeInTheDocument(); // from account
    expect(screen.getByDisplayValue("2")).toBeInTheDocument(); // to account
  });

  test("shows loading state during submission", async () => {
    const slowOnSubmit = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );

    render(
      <TransferForm
        accounts={mockAccounts}
        onSubmit={slowOnSubmit}
        onCancel={mockOnCancel}
      />
    );

    // 填写必要字段
    fireEvent.change(screen.getByLabelText("转出账户"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("转入账户"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/转账金额/), {
      target: { value: "100" },
    });

    const submitButton = screen.getByText("确认转账");
    fireEvent.click(submitButton);

    // 检查加载状态
    expect(submitButton).toBeDisabled();
    expect(screen.getByText("取消")).toBeDisabled();

    await waitFor(() => {
      expect(slowOnSubmit).toHaveBeenCalled();
    });
  });
});
