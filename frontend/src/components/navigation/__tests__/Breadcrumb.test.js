import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Breadcrumb from "../Breadcrumb";

const renderBreadcrumb = (props = {}) => {
  return render(
    <BrowserRouter>
      <Breadcrumb {...props} />
    </BrowserRouter>
  );
};

describe("Breadcrumb Component", () => {
  test("renders nothing when no items provided", () => {
    const { container } = renderBreadcrumb();
    expect(container.firstChild).toBeNull();
  });

  test("renders nothing when empty items array provided", () => {
    const { container } = renderBreadcrumb({ items: [] });
    expect(container.firstChild).toBeNull();
  });

  test("renders single breadcrumb item", () => {
    const items = [{ name: "首页", path: "/" }];
    renderBreadcrumb({ items });

    expect(screen.getByText("首页")).toBeInTheDocument();
    expect(screen.getByText("首页")).toHaveClass("text-gray-500");
  });

  test("renders multiple breadcrumb items with links", () => {
    const items = [
      { name: "首页", path: "/" },
      { name: "账户管理", path: "/accounts" },
      { name: "创建账户", path: "/accounts/create" },
    ];
    renderBreadcrumb({ items });

    // First item should be a link
    const homeLink = screen.getByText("首页");
    expect(homeLink.closest("a")).toHaveAttribute("href", "/");

    // Second item should be a link
    const accountsLink = screen.getByText("账户管理");
    expect(accountsLink.closest("a")).toHaveAttribute("href", "/accounts");

    // Last item should not be a link
    const createAccountText = screen.getByText("创建账户");
    expect(createAccountText.closest("a")).toBeNull();
    expect(createAccountText).toHaveClass("text-gray-500");
  });

  test("renders separators between items", () => {
    const items = [
      { name: "首页", path: "/" },
      { name: "账户管理", path: "/accounts" },
    ];
    const { container } = renderBreadcrumb({ items });

    // Should have one separator SVG
    const separators = container.querySelectorAll("svg");
    expect(separators).toHaveLength(2); // One for home icon, one for separator
  });

  test("renders home icon for first item", () => {
    const items = [
      { name: "首页", path: "/" },
      { name: "账户管理", path: "/accounts" },
    ];
    const { container } = renderBreadcrumb({ items });

    // Should have home icon in the first link
    const homeLink = screen.getByText("首页").closest("a");
    const homeIcon = homeLink.querySelector("svg");
    expect(homeIcon).toBeInTheDocument();
  });

  test("applies correct CSS classes", () => {
    const items = [
      { name: "首页", path: "/" },
      { name: "当前页面", path: "/current" },
    ];
    renderBreadcrumb({ items });

    // First item (link) should have link classes
    const homeLink = screen.getByText("首页");
    expect(homeLink).toHaveClass("text-gray-700", "hover:text-blue-600");

    // Last item (current page) should have current page classes
    const currentPage = screen.getByText("当前页面");
    expect(currentPage).toHaveClass("text-gray-500");
  });

  test("has proper accessibility attributes", () => {
    const items = [
      { name: "首页", path: "/" },
      { name: "账户管理", path: "/accounts" },
    ];
    renderBreadcrumb({ items });

    const nav = screen.getByRole("navigation");
    expect(nav).toHaveAttribute("aria-label", "面包屑导航");
  });
});
