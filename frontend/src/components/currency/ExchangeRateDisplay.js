import React, { useState, useEffect } from "react";
import { Loading } from "../common";

const ExchangeRateDisplay = ({
  fromCurrency,
  toCurrency,
  amount = 1,
  showHistory = false,
  className = "",
}) => {
  const [rate, setRate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (fromCurrency && toCurrency && fromCurrency !== toCurrency) {
      fetchExchangeRate();
    }
  }, [fromCurrency, toCurrency]);

  const fetchExchangeRate = async () => {
    try {
      setLoading(true);
      setError(null);

      // 调用后端API获取汇率
      const response = await fetch(
        `/api/exchange-rates/${fromCurrency}/${toCurrency}`
      );
      if (!response.ok) {
        throw new Error("获取汇率失败");
      }

      const data = await response.json();
      setRate(data.rate);
      setLastUpdated(new Date(data.updated_at));

      if (showHistory) {
        // 获取历史汇率数据
        const historyResponse = await fetch(
          `/api/exchange-rates/${fromCurrency}/${toCurrency}/history?days=7`
        );
        if (historyResponse.ok) {
          const historyData = await historyResponse.json();
          setHistory(historyData);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value, currency) => {
    return new Intl.NumberFormat("zh-CN", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    }).format(value);
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const calculateTrend = () => {
    if (history.length < 2) return null;

    const current = history[0].rate;
    const previous = history[1].rate;
    const change = ((current - previous) / previous) * 100;

    return {
      change: change.toFixed(2),
      isPositive: change > 0,
    };
  };

  if (!fromCurrency || !toCurrency || fromCurrency === toCurrency) {
    return null;
  }

  if (loading) {
    return (
      <div className={`p-4 bg-white rounded-lg border ${className}`}>
        <Loading size="sm" text="获取汇率中..." />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`p-4 bg-red-50 border border-red-200 rounded-lg ${className}`}
      >
        <div className="flex items-center">
          <svg
            className="w-5 h-5 text-red-400 mr-2"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <span className="text-red-700 text-sm">{error}</span>
        </div>
        <button
          onClick={fetchExchangeRate}
          className="mt-2 text-red-600 hover:text-red-800 text-sm underline"
        >
          重试
        </button>
      </div>
    );
  }

  if (!rate) {
    return null;
  }

  const trend = calculateTrend();
  const convertedAmount = amount * rate;

  return (
    <div className={`p-4 bg-white rounded-lg border ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-600">
            {fromCurrency} → {toCurrency}
          </span>
          {trend && (
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                trend.isPositive
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {trend.isPositive ? "+" : ""}
              {trend.change}%
            </span>
          )}
        </div>
        <button
          onClick={fetchExchangeRate}
          className="text-gray-400 hover:text-gray-600 p-1"
          title="刷新汇率"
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
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold text-gray-900">
            1 {fromCurrency} = {rate.toFixed(6)} {toCurrency}
          </span>
        </div>

        {amount !== 1 && (
          <div className="text-sm text-gray-600">
            {formatCurrency(amount, fromCurrency)} ={" "}
            {formatCurrency(convertedAmount, toCurrency)}
          </div>
        )}

        {lastUpdated && (
          <div className="text-xs text-gray-500">
            更新时间: {formatDate(lastUpdated)}
          </div>
        )}
      </div>

      {showHistory && history.length > 0 && (
        <div className="mt-4 pt-4 border-t">
          <h4 className="text-sm font-medium text-gray-700 mb-2">近期汇率</h4>
          <div className="space-y-1">
            {history.slice(0, 5).map((item, index) => (
              <div
                key={index}
                className="flex justify-between text-xs text-gray-600"
              >
                <span>{formatDate(new Date(item.date))}</span>
                <span>{item.rate.toFixed(6)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExchangeRateDisplay;
