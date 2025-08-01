import React, { useState, useEffect } from "react";
import { Input, Button } from "../common";
import CurrencySelector from "./CurrencySelector";
import ExchangeRateDisplay from "./ExchangeRateDisplay";

const CurrencyConverter = ({
  initialFromCurrency = "CNY",
  initialToCurrency = "USD",
  initialAmount = 100,
  onConvert,
  className = "",
}) => {
  const [fromCurrency, setFromCurrency] = useState(initialFromCurrency);
  const [toCurrency, setToCurrency] = useState(initialToCurrency);
  const [amount, setAmount] = useState(initialAmount.toString());
  const [convertedAmount, setConvertedAmount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (amount && fromCurrency && toCurrency && fromCurrency !== toCurrency) {
      const debounceTimer = setTimeout(() => {
        handleConvert();
      }, 500);

      return () => clearTimeout(debounceTimer);
    }
  }, [amount, fromCurrency, toCurrency]);

  const handleConvert = async () => {
    if (
      !amount ||
      !fromCurrency ||
      !toCurrency ||
      fromCurrency === toCurrency
    ) {
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("请输入有效的金额");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/exchange-rates/${fromCurrency}/${toCurrency}`
      );
      if (!response.ok) {
        throw new Error("获取汇率失败");
      }

      const data = await response.json();
      const result = numAmount * data.rate;
      setConvertedAmount(result);

      if (onConvert) {
        onConvert({
          fromCurrency,
          toCurrency,
          amount: numAmount,
          convertedAmount: result,
          rate: data.rate,
        });
      }
    } catch (err) {
      setError(err.message);
      setConvertedAmount(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSwapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleAmountChange = (e) => {
    const value = e.target.value;
    // 只允许数字和小数点
    if (value === "" || /^\\d*\\.?\\d*$/.test(value)) {
      setAmount(value);
    }
  };

  const formatCurrency = (value, currency) => {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className={`p-6 bg-white rounded-lg border shadow-sm ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">货币转换器</h3>

      <div className="space-y-4">
        {/* 输入金额 */}
        <div>
          <Input
            label="转换金额"
            type="text"
            value={amount}
            onChange={handleAmountChange}
            placeholder="请输入金额"
            error={error}
            required
          />
        </div>

        {/* 源货币选择 */}
        <div>
          <CurrencySelector
            label="从"
            value={fromCurrency}
            onChange={(e) => setFromCurrency(e.target.value)}
            required
          />
        </div>

        {/* 交换按钮 */}
        <div className="flex justify-center">
          <Button
            onClick={handleSwapCurrencies}
            variant="outline"
            size="sm"
            className="p-2"
            title="交换货币"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
              />
            </svg>
          </Button>
        </div>

        {/* 目标货币选择 */}
        <div>
          <CurrencySelector
            label="到"
            value={toCurrency}
            onChange={(e) => setToCurrency(e.target.value)}
            required
          />
        </div>

        {/* 转换结果 */}
        {convertedAmount !== null && !loading && (
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="text-center">
              <div className="text-sm text-blue-600 mb-1">转换结果</div>
              <div className="text-2xl font-bold text-blue-900">
                {formatCurrency(convertedAmount, toCurrency)}
              </div>
              <div className="text-sm text-blue-600 mt-1">
                {formatCurrency(parseFloat(amount), fromCurrency)} ={" "}
                {formatCurrency(convertedAmount, toCurrency)}
              </div>
            </div>
          </div>
        )}

        {/* 加载状态 */}
        {loading && (
          <div className="p-4 bg-gray-50 rounded-lg border">
            <div className="flex items-center justify-center">
              <svg
                className="animate-spin h-5 w-5 text-gray-600 mr-2"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span className="text-gray-600">转换中...</span>
            </div>
          </div>
        )}

        {/* 手动转换按钮 */}
        <div className="flex justify-center">
          <Button
            onClick={handleConvert}
            disabled={
              loading ||
              !amount ||
              !fromCurrency ||
              !toCurrency ||
              fromCurrency === toCurrency
            }
            loading={loading}
          >
            立即转换
          </Button>
        </div>
      </div>

      {/* 汇率显示 */}
      {fromCurrency && toCurrency && fromCurrency !== toCurrency && (
        <div className="mt-6">
          <ExchangeRateDisplay
            fromCurrency={fromCurrency}
            toCurrency={toCurrency}
            amount={parseFloat(amount) || 1}
            showHistory={true}
          />
        </div>
      )}
    </div>
  );
};

export default CurrencyConverter;
