import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import QuickActions from "../QuickActions";

const renderQuickActions = () => {
  return render(
    <BrowserRouter>
      <QuickActions />
    </BrowserRouter>
  );
};

describe("QuickActions Component", () => {
  test("renders page title and description", () => {
    renderQuickActions();

    expect(screen.getByText("快速操作")).toBeInTheDocument();
    expect(
      screen.getByText("选择下面的操作快速完成常用任务")
    ).toBeInTheDocument();
  });

  test("renders all quick action items", () => {
    renderQuickActions();

    expect(screen.getByText("记录收入")).toBeInTheDocument();
    expect(screen.getByText("记录支出")).toBeInTheDocument();
    expect(screen.getByText("账户转账")).toBeInTheDocument();
    expect(screen.getByText("创建账户")).toBeInTheDocument();
    expect(screen.getByText("查看统计")).toBeInTheDocument();
    expect(screen.getByText("汇率查询")).toBeInTheDocument();
  });

  test("renders action descriptions", () => {
    renderQuickActions();

    expect(screen.getByText("快速记录一笔收入交易")).toBeInTheDocument();
    expect(screen.getByText("快速记录一笔支出交易")).toBeInTheDocument();
    expect(screen.getByText("在不同账户之间转移资金")).toBeInTheDocument();
    expect(screen.getByText("添加新的银行账户或钱包")).toBeInTheDocument();
    expect(screen.getByText("查看财务统计和分析报告")).toBeInTheDocument();
    expect(screen.getByText("查看最新的汇率信息")).toBeInTheDocument();
  });

  test("renders recent actions section", () => {
    renderQuickActions();

    expect(screen.getByText("最近使用")).toBeInTheDocument();
    expect(screen.getByText("暂无最近使用的操作")).toBeInTheDocument();
    expect(
      screen.getByText("使用上面的快速操作后，这里会显示您最近的操作历史")
    ).toBeInTheDocument();
  });

  test("renders keyboard shortcuts section", () => {
    renderQuickActions();

    expect(screen.getByText("快捷键提示")).toBeInTheDocument();
    expect(screen.getByText(/Ctrl \+ N/)).toBeInTheDocument();
    expect(screen.getByText(/Ctrl \+ T/)).toBeInTheDocument();
    expect(screen.getByText(/Ctrl \+ S/)).toBeInTheDocument();
  });

  test("action links have correct href attributes", () => {
    renderQuickActions();

    const incomeLink = screen.getByText("记录收入").closest("a");
    expect(incomeLink).toHaveAttribute(
      "href",
      "/transactions?action=create&type=income"
    );

    const expenseLink = screen.getByText("记录支出").closest("a");
    expect(expenseLink).toHaveAttribute(
      "href",
      "/transactions?action=create&type=expense"
    );

    const transferLink = screen.getByText("账户转账").closest("a");
    expect(transferLink).toHaveAttribute("href", "/accounts?action=transfer");

    const createAccountLink = screen.getByText("创建账户").closest("a");
    expect(createAccountLink).toHaveAttribute(
      "href",
      "/accounts?action=create"
    );

    const statisticsLink = screen.getByText("查看统计").closest("a");
    expect(statisticsLink).toHaveAttribute("href", "/statistics");

    const exchangeRatesLink = screen.getByText("汇率查询").closest("a");
    expect(exchangeRatesLink).toHaveAttribute("href", "/exchange-rates");
  });

  test("action items have correct color classes", () => {
    renderQuickActions();

    const incomeLink = screen.getByText("记录收入").closest("a");
    expect(incomeLink).toHaveClass(
      "bg-green-50",
      "hover:bg-green-100",
      "border-green-200",
      "text-green-700"
    );

    const expenseLink = screen.getByText("记录支出").closest("a");
    expect(expenseLink).toHaveClass(
      "bg-red-50",
      "hover:bg-red-100",
      "border-red-200",
      "text-red-700"
    );

    const transferLink = screen.getByText("账户转账").closest("a");
    expect(transferLink).toHaveClass(
      "bg-blue-50",
      "hover:bg-blue-100",
      "border-blue-200",
      "text-blue-700"
    );
  });

  test("renders with correct layout structure", () => {
    const { container } = renderQuickActions();

    // Check for main container
    const mainContainer = container.querySelector(".min-h-screen.bg-gray-50");
    expect(mainContainer).toBeInTheDocument();

    // Check for grid layout
    const gridContainer = container.querySelector(
      ".grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3"
    );
    expect(gridContainer).toBeInTheDocument();
  });
});
