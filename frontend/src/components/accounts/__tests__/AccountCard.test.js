import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import AccountCard from "../AccountCard";

const mockAccount = {
  id: "1",
  name: "测试账户",
  type: "checking",
  currency: "CNY",
  balance: 1000.5,
  description: "这是一个测试账户",
  is_active: true,
  updated_at: "2023-01-01T00:00:00Z",
};

const mockGetTypeLabel = (type) => {
  const labels = {
    checking: "支票账户",
    savings: "储蓄账户",
    credit: "信用账户",
  };
  return labels[type] || type;
};

const mockGetTypeColor = (type) => {
  return "bg-blue-100 text-blue-800";
};

describe("AccountCard", () => {
  test("renders account information correctly", () => {
    render(
      <AccountCard
        account={mockAccount}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    expect(screen.getByText("测试账户")).toBeInTheDocument();
    expect(screen.getByText("支票账户")).toBeInTheDocument();
    expect(screen.getByText("CNY")).toBeInTheDocument();
    expect(screen.getByText("这是一个测试账户")).toBeInTheDocument();
  });

  test("calls onClick when card is clicked", () => {
    const mockOnClick = jest.fn();
    render(
      <AccountCard
        account={mockAccount}
        onClick={mockOnClick}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    fireEvent.click(screen.getByText("测试账户"));
    expect(mockOnClick).toHaveBeenCalled();
  });

  test("shows selected state when isSelected is true", () => {
    const { container } = render(
      <AccountCard
        account={mockAccount}
        isSelected={true}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    const cardElement = container.firstChild;
    expect(cardElement).toHaveClass("border-blue-500");
  });

  test("shows action buttons when showActions is true", () => {
    render(
      <AccountCard
        account={mockAccount}
        showActions={true}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    expect(screen.getByText("编辑")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /删除/i })).toBeInTheDocument();
  });

  test("hides action buttons when showActions is false", () => {
    render(
      <AccountCard
        account={mockAccount}
        showActions={false}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    expect(screen.queryByText("编辑")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /删除/i })
    ).not.toBeInTheDocument();
  });

  test("calls onEdit when edit button is clicked", () => {
    const mockOnEdit = jest.fn();
    render(
      <AccountCard
        account={mockAccount}
        onEdit={mockOnEdit}
        showActions={true}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    fireEvent.click(screen.getByText("编辑"));
    expect(mockOnEdit).toHaveBeenCalled();
  });

  test("calls onDelete when delete button is clicked", () => {
    const mockOnDelete = jest.fn();
    render(
      <AccountCard
        account={mockAccount}
        onDelete={mockOnDelete}
        showActions={true}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /删除/i }));
    expect(mockOnDelete).toHaveBeenCalled();
  });

  test("shows inactive state for inactive accounts", () => {
    const inactiveAccount = { ...mockAccount, is_active: false };
    const { container } = render(
      <AccountCard
        account={inactiveAccount}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    expect(screen.getByText("已停用")).toBeInTheDocument();
    expect(container.firstChild).toHaveClass("opacity-60");
  });

  test("displays balance with correct color for different account types", () => {
    // 测试正余额的支票账户
    render(
      <AccountCard
        account={mockAccount}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    // 应该显示绿色（正数余额）
    const balanceElement = screen.getByText(/¥1,000.50/);
    expect(balanceElement).toHaveClass("text-green-600");
  });

  test("displays credit account balance correctly", () => {
    const creditAccount = {
      ...mockAccount,
      type: "credit",
      balance: 500, // 正数表示欠款
    };

    render(
      <AccountCard
        account={creditAccount}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    expect(screen.getByText(/欠款/)).toBeInTheDocument();
  });

  test("does not trigger onClick when action buttons are clicked", () => {
    const mockOnClick = jest.fn();
    const mockOnEdit = jest.fn();

    render(
      <AccountCard
        account={mockAccount}
        onClick={mockOnClick}
        onEdit={mockOnEdit}
        showActions={true}
        getTypeLabel={mockGetTypeLabel}
        getTypeColor={mockGetTypeColor}
      />
    );

    fireEvent.click(screen.getByText("编辑"));
    expect(mockOnEdit).toHaveBeenCalled();
    expect(mockOnClick).not.toHaveBeenCalled();
  });
});
