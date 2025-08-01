import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Sidebar from "../Sidebar";

const renderSidebar = (props = {}) => {
  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    ...props,
  };

  return render(
    <BrowserRouter>
      <Sidebar {...defaultProps} />
    </BrowserRouter>
  );
};

describe("Sidebar Component", () => {
  test("renders sidebar with navigation sections", () => {
    renderSidebar();

    // Check section headers
    expect(screen.getByText("概览")).toBeInTheDocument();
    expect(screen.getByText("财务管理")).toBeInTheDocument();
    expect(screen.getByText("分析报告")).toBeInTheDocument();
    expect(screen.getByText("工具")).toBeInTheDocument();
    expect(screen.getByText("设置")).toBeInTheDocument();
  });

  test("renders navigation items", () => {
    renderSidebar();

    // Check some navigation items
    expect(screen.getByText("仪表板")).toBeInTheDocument();
    expect(screen.getByText("账户管理")).toBeInTheDocument();
    expect(screen.getByText("交易记录")).toBeInTheDocument();
    expect(screen.getByText("统计分析")).toBeInTheDocument();
    expect(screen.getByText("汇率查询")).toBeInTheDocument();
  });

  test("calls onClose when close button is clicked", () => {
    const onClose = jest.fn();
    renderSidebar({ onClose });

    const closeButton = screen.getByRole("button");
    fireEvent.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("calls onClose when navigation item is clicked", () => {
    const onClose = jest.fn();
    renderSidebar({ onClose });

    const dashboardLink = screen.getByText("仪表板");
    fireEvent.click(dashboardLink);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("applies correct classes when closed", () => {
    const { container } = renderSidebar({ isOpen: false });

    const sidebar = container.querySelector(".fixed.inset-y-0.left-0");
    expect(sidebar).toHaveClass("-translate-x-full");
  });

  test("applies correct classes when open", () => {
    const { container } = renderSidebar({ isOpen: true });

    const sidebar = container.querySelector(".fixed.inset-y-0.left-0");
    expect(sidebar).toHaveClass("translate-x-0");
  });

  test("renders overlay when open on mobile", () => {
    const { container } = renderSidebar({ isOpen: true });

    const overlay = container.querySelector(".fixed.inset-0.z-40.bg-gray-600");
    expect(overlay).toBeInTheDocument();
  });

  test("does not render overlay when closed", () => {
    const { container } = renderSidebar({ isOpen: false });

    const overlay = container.querySelector(".fixed.inset-0.z-40.bg-gray-600");
    expect(overlay).not.toBeInTheDocument();
  });

  test("calls onClose when overlay is clicked", () => {
    const onClose = jest.fn();
    const { container } = renderSidebar({ isOpen: true, onClose });

    const overlay = container.querySelector(".fixed.inset-0.z-40.bg-gray-600");
    fireEvent.click(overlay);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("displays user information in sidebar footer", () => {
    renderSidebar();

    expect(screen.getByText("用户")).toBeInTheDocument();
    expect(screen.getByText("user@example.com")).toBeInTheDocument();
  });
});
