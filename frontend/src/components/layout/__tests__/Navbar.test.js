import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Navbar from "../Navbar";

const renderNavbar = (props = {}) => {
  const defaultProps = {
    user: { name: "测试用户", email: "test@example.com" },
    onLogout: jest.fn(),
    onMenuClick: jest.fn(),
    ...props,
  };

  return render(
    <BrowserRouter>
      <Navbar {...defaultProps} />
    </BrowserRouter>
  );
};

describe("Navbar Component", () => {
  test("renders logo and navigation items", () => {
    renderNavbar();

    expect(screen.getByText("多货币记账")).toBeInTheDocument();
    expect(screen.getByText("仪表板")).toBeInTheDocument();
    expect(screen.getByText("账户")).toBeInTheDocument();
    expect(screen.getByText("交易")).toBeInTheDocument();
    expect(screen.getByText("统计")).toBeInTheDocument();
  });

  test("displays user information", () => {
    const user = { name: "张三", email: "zhangsan@example.com" };
    renderNavbar({ user });

    // Click user menu to open dropdown
    const userButton = screen.getByRole("button", { name: /打开用户菜单/ });
    fireEvent.click(userButton);

    expect(screen.getByText("张三")).toBeInTheDocument();
    expect(screen.getByText("zhangsan@example.com")).toBeInTheDocument();
  });

  test("calls onLogout when logout button is clicked", () => {
    const onLogout = jest.fn();
    renderNavbar({ onLogout });

    // Open user menu
    const userButton = screen.getByRole("button", { name: /打开用户菜单/ });
    fireEvent.click(userButton);

    // Click logout button
    const logoutButton = screen.getByText("退出登录");
    fireEvent.click(logoutButton);

    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  test("calls onMenuClick when mobile menu button is clicked", () => {
    const onMenuClick = jest.fn();
    renderNavbar({ onMenuClick });

    // Find mobile menu button (should be visible on mobile)
    const menuButton = screen.getByRole("button", { name: /打开主菜单/ });
    fireEvent.click(menuButton);

    expect(onMenuClick).toHaveBeenCalledTimes(1);
  });

  test("shows user menu dropdown when clicked", () => {
    renderNavbar();

    // Initially, user menu items should not be visible
    expect(screen.queryByText("个人设置")).not.toBeInTheDocument();
    expect(screen.queryByText("系统设置")).not.toBeInTheDocument();

    // Click user button to open dropdown
    const userButton = screen.getByRole("button", { name: /打开用户菜单/ });
    fireEvent.click(userButton);

    // Now user menu items should be visible
    expect(screen.getByText("个人设置")).toBeInTheDocument();
    expect(screen.getByText("系统设置")).toBeInTheDocument();
    expect(screen.getByText("退出登录")).toBeInTheDocument();
  });

  test("closes user menu when menu item is clicked", () => {
    renderNavbar();

    // Open user menu
    const userButton = screen.getByRole("button", { name: /打开用户菜单/ });
    fireEvent.click(userButton);

    expect(screen.getByText("个人设置")).toBeInTheDocument();

    // Click a menu item
    const profileLink = screen.getByText("个人设置");
    fireEvent.click(profileLink);

    // Menu should close (items should not be visible)
    expect(screen.queryByText("个人设置")).not.toBeInTheDocument();
  });
});
