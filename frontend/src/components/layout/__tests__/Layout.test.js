import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Layout from "../Layout";

// Mock the child components
jest.mock("../Navbar", () => {
  return function MockNavbar({ user, onLogout, onMenuClick }) {
    return (
      <div data-testid="navbar">
        <span>Navbar - {user?.name}</span>
        <button onClick={onLogout}>Logout</button>
        <button onClick={onMenuClick}>Menu</button>
      </div>
    );
  };
});

jest.mock("../Sidebar", () => {
  return function MockSidebar({ isOpen, onClose }) {
    return (
      <div data-testid="sidebar" className={isOpen ? "open" : "closed"}>
        <span>Sidebar</span>
        <button onClick={onClose}>Close</button>
      </div>
    );
  };
});

const renderLayout = (props = {}) => {
  const defaultProps = {
    user: { name: "测试用户", email: "test@example.com" },
    onLogout: jest.fn(),
    children: <div data-testid="main-content">Main Content</div>,
    ...props,
  };

  return render(
    <BrowserRouter>
      <Layout {...defaultProps} />
    </BrowserRouter>
  );
};

describe("Layout Component", () => {
  test("renders navbar, sidebar, and main content", () => {
    renderLayout();

    expect(screen.getByTestId("navbar")).toBeInTheDocument();
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("main-content")).toBeInTheDocument();
  });

  test("passes user prop to navbar", () => {
    const user = { name: "张三", email: "zhangsan@example.com" };
    renderLayout({ user });

    expect(screen.getByText("Navbar - 张三")).toBeInTheDocument();
  });

  test("passes onLogout prop to navbar", () => {
    const onLogout = jest.fn();
    renderLayout({ onLogout });

    const logoutButton = screen.getByText("Logout");
    fireEvent.click(logoutButton);

    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  test("opens sidebar when menu button is clicked", () => {
    renderLayout();

    // Initially sidebar should be closed
    const sidebar = screen.getByTestId("sidebar");
    expect(sidebar).toHaveClass("closed");

    // Click menu button to open sidebar
    const menuButton = screen.getByText("Menu");
    fireEvent.click(menuButton);

    // Sidebar should now be open
    expect(sidebar).toHaveClass("open");
  });

  test("closes sidebar when close button is clicked", () => {
    renderLayout();

    // Open sidebar first
    const menuButton = screen.getByText("Menu");
    fireEvent.click(menuButton);

    const sidebar = screen.getByTestId("sidebar");
    expect(sidebar).toHaveClass("open");

    // Close sidebar
    const closeButton = screen.getByText("Close");
    fireEvent.click(closeButton);

    // Sidebar should now be closed
    expect(sidebar).toHaveClass("closed");
  });

  test("renders children in main content area", () => {
    const customContent = (
      <div data-testid="custom-content">Custom Content</div>
    );
    renderLayout({ children: customContent });

    expect(screen.getByTestId("custom-content")).toBeInTheDocument();
    expect(screen.getByText("Custom Content")).toBeInTheDocument();
  });

  test("has correct layout structure", () => {
    const { container } = renderLayout();

    // Check for main layout container
    const layoutContainer = container.querySelector(".min-h-screen.bg-gray-50");
    expect(layoutContainer).toBeInTheDocument();

    // Check for main content area with left padding for sidebar
    const mainContent = container.querySelector(".lg\\:pl-64");
    expect(mainContent).toBeInTheDocument();
  });
});
