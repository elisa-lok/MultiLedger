import React, { useState, useEffect } from "react";
import { Select } from "../common";

const CurrencySelector = ({
  value,
  onChange,
  label = "货币",
  placeholder = "请选择货币",
  error,
  required = false,
  disabled = false,
  showFlag = true,
  className = "",
}) => {
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);

  // 常用货币列表
  const commonCurrencies = [
    { code: "CNY", name: "人民币", symbol: "¥", flag: "🇨🇳" },
    { code: "USD", name: "美元", symbol: "$", flag: "🇺🇸" },
    { code: "EUR", name: "欧元", symbol: "€", flag: "🇪🇺" },
    { code: "GBP", name: "英镑", symbol: "£", flag: "🇬🇧" },
    { code: "JPY", name: "日元", symbol: "¥", flag: "🇯🇵" },
    { code: "HKD", name: "港币", symbol: "HK$", flag: "🇭🇰" },
    { code: "NZD", name: "纽元", symbol: "NZ$", flag: "🇳🇿" },
    { code: "AUD", name: "澳元", symbol: "A$", flag: "🇦🇺" },
    { code: "CAD", name: "加元", symbol: "C$", flag: "🇨🇦" },
    { code: "SGD", name: "新加坡元", symbol: "S$", flag: "🇸🇬" },
    { code: "KRW", name: "韩元", symbol: "₩", flag: "🇰🇷" },
  ];

  useEffect(() => {
    // 模拟从API获取货币列表
    const fetchCurrencies = async () => {
      try {
        setLoading(true);
        // 这里可以调用实际的API
        // const response = await fetch('/api/currencies');
        // const data = await response.json();

        // 暂时使用静态数据
        setCurrencies(commonCurrencies);
      } catch (error) {
        console.error("获取货币列表失败:", error);
        setCurrencies(commonCurrencies);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrencies();
  }, []);

  const currencyOptions = currencies.map((currency) => ({
    value: currency.code,
    label: showFlag
      ? `${currency.flag} ${currency.code} - ${currency.name}`
      : `${currency.code} - ${currency.name}`,
  }));

  if (loading) {
    return (
      <div className={`mb-4 ${className}`}>
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        <div className="animate-pulse">
          <div className="h-10 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <Select
      label={label}
      value={value}
      onChange={onChange}
      options={currencyOptions}
      placeholder={placeholder}
      error={error}
      required={required}
      disabled={disabled}
      className={className}
    />
  );
};

export default CurrencySelector;
