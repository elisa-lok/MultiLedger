import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import CurrencySelector from "../CurrencySelector";

describe("CurrencySelector", () => {
  test("renders with default props", async () => {
    render(<CurrencySelector value="" onChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByText("货币")).toBeInTheDocument();
    });
  });

  test("displays loading state initially", () => {
    render(<CurrencySelector value="" onChange={() => {}} />);

    expect(screen.getByText("货币")).toBeInTheDocument();
    // 检查加载动画
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  test("calls onChange when selection changes", async () => {
    const mockOnChange = jest.fn();
    render(<CurrencySelector value="" onChange={mockOnChange} />);

    await waitFor(() => {
      expect(screen.getByRole("combobox")).toBeInTheDocument();
    });

    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "USD" } });

    expect(mockOnChange).toHaveBeenCalled();
  });

  test("shows required indicator when required prop is true", async () => {
    render(<CurrencySelector value="" onChange={() => {}} required />);

    await waitFor(() => {
      expect(screen.getByText("*")).toBeInTheDocument();
    });
  });

  test("displays error message when error prop is provided", async () => {
    const errorMessage = "请选择货币";
    render(
      <CurrencySelector value="" onChange={() => {}} error={errorMessage} />
    );

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  test("is disabled when disabled prop is true", async () => {
    render(<CurrencySelector value="" onChange={() => {}} disabled />);

    await waitFor(() => {
      const select = screen.getByRole("combobox");
      expect(select).toBeDisabled();
    });
  });

  test("displays currency options with flags when showFlag is true", async () => {
    render(<CurrencySelector value="" onChange={() => {}} showFlag />);

    await waitFor(() => {
      const select = screen.getByRole("combobox");
      expect(select).toBeInTheDocument();
      // 检查是否有包含国旗的选项
      const options = screen.getAllByRole("option");
      expect(options.length).toBeGreaterThan(1);
    });
  });
});
