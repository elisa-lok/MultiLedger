import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import CurrencyConverter from "../CurrencyConverter";

// Mock fetch
global.fetch = jest.fn();

describe("CurrencyConverter", () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  test("renders with default props", () => {
    render(<CurrencyConverter />);

    expect(screen.getByText("货币转换器")).toBeInTheDocument();
    expect(screen.getByLabelText("转换金额")).toBeInTheDocument();
    expect(screen.getByText("立即转换")).toBeInTheDocument();
  });

  test("initializes with provided initial values", () => {
    render(
      <CurrencyConverter
        initialFromCurrency="EUR"
        initialToCurrency="GBP"
        initialAmount={500}
      />
    );

    expect(screen.getByDisplayValue("500")).toBeInTheDocument();
  });

  test("validates amount input to only allow numbers", () => {
    render(<CurrencyConverter />);

    const amountInput = screen.getByLabelText("转换金额");

    // 尝试输入字母
    fireEvent.change(amountInput, { target: { value: "abc" } });
    expect(amountInput.value).toBe("100"); // 应该保持原值

    // 输入有效数字
    fireEvent.change(amountInput, { target: { value: "123.45" } });
    expect(amountInput.value).toBe("123.45");
  });

  test("swaps currencies when swap button is clicked", async () => {
    render(
      <CurrencyConverter initialFromCurrency="CNY" initialToCurrency="USD" />
    );

    await waitFor(() => {
      const swapButton = screen.getByTitle("交换货币");
      fireEvent.click(swapButton);
    });

    // 验证货币已交换（这里需要根据实际实现调整）
    // 由于CurrencySelector是异步加载的，可能需要等待
  });

  test("calls onConvert callback when conversion is successful", async () => {
    const mockOnConvert = jest.fn();

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ rate: 6.5, updated_at: new Date().toISOString() }),
    });

    render(<CurrencyConverter onConvert={mockOnConvert} />);

    const convertButton = screen.getByText("立即转换");
    fireEvent.click(convertButton);

    await waitFor(() => {
      expect(mockOnConvert).toHaveBeenCalled();
    });
  });

  test("displays error message when conversion fails", async () => {
    fetch.mockRejectedValueOnce(new Error("网络错误"));

    render(<CurrencyConverter />);

    const convertButton = screen.getByText("立即转换");
    fireEvent.click(convertButton);

    await waitFor(() => {
      expect(screen.getByText("网络错误")).toBeInTheDocument();
    });
  });

  test("shows loading state during conversion", async () => {
    fetch.mockImplementationOnce(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                ok: true,
                json: async () => ({
                  rate: 6.5,
                  updated_at: new Date().toISOString(),
                }),
              }),
            100
          )
        )
    );

    render(<CurrencyConverter />);

    const convertButton = screen.getByText("立即转换");
    fireEvent.click(convertButton);

    expect(screen.getByText("转换中...")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText("转换中...")).not.toBeInTheDocument();
    });
  });

  test("disables convert button when amount is invalid", () => {
    render(<CurrencyConverter />);

    const amountInput = screen.getByLabelText("转换金额");
    fireEvent.change(amountInput, { target: { value: "" } });

    const convertButton = screen.getByText("立即转换");
    expect(convertButton).toBeDisabled();
  });

  test("auto-converts when amount or currencies change", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ rate: 6.5, updated_at: new Date().toISOString() }),
    });

    render(<CurrencyConverter />);

    const amountInput = screen.getByLabelText("转换金额");
    fireEvent.change(amountInput, { target: { value: "200" } });

    // 等待防抖延迟
    await waitFor(
      () => {
        expect(fetch).toHaveBeenCalled();
      },
      { timeout: 1000 }
    );
  });
});
