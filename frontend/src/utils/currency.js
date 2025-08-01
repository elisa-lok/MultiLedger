// 货币工具函数

// 支持的货币列表
export const SUPPORTED_CURRENCIES = {
  USD: { name: "US Dollar", symbol: "$", flag: "🇺🇸" },
  EUR: { name: "Euro", symbol: "€", flag: "🇪🇺" },
  GBP: { name: "British Pound", symbol: "£", flag: "🇬🇧" },
  JPY: { name: "Japanese Yen", symbol: "¥", flag: "🇯🇵" },
  CNY: { name: "Chinese Yuan", symbol: "¥", flag: "🇨🇳" },
  CAD: { name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦" },
  AUD: { name: "Australian Dollar", symbol: "A$", flag: "🇦🇺" },
  NZD: { name: "New Zealand Dollar", symbol: "NZ$", flag: "🇳🇿" },
  CHF: { name: "Swiss Franc", symbol: "CHF", flag: "🇨🇭" },
  HKD: { name: "Hong Kong Dollar", symbol: "HK$", flag: "🇭🇰" },
  SGD: { name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬" },
  KRW: { name: "South Korean Won", symbol: "₩", flag: "🇰🇷" },
  INR: { name: "Indian Rupee", symbol: "₹", flag: "🇮🇳" },
};

// 格式化货币
export const formatCurrency = (amount, currency = "USD", options = {}) => {
  const {
    showSymbol = true,
    showCode = false,
    decimals = 2,
    locale = "en-US",
  } = options;

  if (amount === null || amount === undefined || isNaN(amount)) {
    return showSymbol ? `${getCurrencySymbol(currency)}0.00` : "0.00";
  }

  const numericAmount = parseFloat(amount);

  try {
    // 使用 Intl.NumberFormat 进行格式化
    const formatter = new Intl.NumberFormat(locale, {
      style: showSymbol ? "currency" : "decimal",
      currency: currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

    let formatted = formatter.format(numericAmount);

    // 如果需要显示货币代码
    if (showCode && !showSymbol) {
      formatted = `${formatted} ${currency}`;
    }

    return formatted;
  } catch (error) {
    // 回退到简单格式化
    const symbol = showSymbol ? getCurrencySymbol(currency) : "";
    const code = showCode && !showSymbol ? ` ${currency}` : "";
    return `${symbol}${numericAmount.toFixed(decimals)}${code}`;
  }
};

// 获取货币符号
export const getCurrencySymbol = (currency) => {
  return SUPPORTED_CURRENCIES[currency]?.symbol || currency;
};

// 获取货币名称
export const getCurrencyName = (currency) => {
  return SUPPORTED_CURRENCIES[currency]?.name || currency;
};

// 获取货币旗帜
export const getCurrencyFlag = (currency) => {
  return SUPPORTED_CURRENCIES[currency]?.flag || "🏳️";
};

// 获取所有支持的货币选项
export const getCurrencyOptions = () => {
  return Object.entries(SUPPORTED_CURRENCIES).map(([code, info]) => ({
    value: code,
    label: `${info.flag} ${code} - ${info.name}`,
    symbol: info.symbol,
    name: info.name,
    flag: info.flag,
  }));
};

// 解析货币金额
export const parseCurrencyAmount = (value) => {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    // 移除货币符号和空格
    const cleaned = value.replace(/[^\d.-]/g, "");
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  }

  return 0;
};

// 验证货币代码
export const isValidCurrency = (currency) => {
  return currency && SUPPORTED_CURRENCIES.hasOwnProperty(currency);
};

// 货币转换（需要汇率）
export const convertCurrency = (
  amount,
  fromCurrency,
  toCurrency,
  exchangeRate
) => {
  if (!amount || !exchangeRate || fromCurrency === toCurrency) {
    return amount;
  }

  return amount * exchangeRate;
};

// 格式化汇率
export const formatExchangeRate = (
  rate,
  fromCurrency,
  toCurrency,
  decimals = 4
) => {
  if (!rate || !fromCurrency || !toCurrency) {
    return "N/A";
  }

  const formattedRate = parseFloat(rate).toFixed(decimals);
  return `1 ${fromCurrency} = ${formattedRate} ${toCurrency}`;
};

// 计算百分比变化
export const calculatePercentageChange = (oldValue, newValue) => {
  if (!oldValue || oldValue === 0) {
    return 0;
  }

  return ((newValue - oldValue) / oldValue) * 100;
};

// 格式化百分比
export const formatPercentage = (percentage, decimals = 2) => {
  if (percentage === null || percentage === undefined || isNaN(percentage)) {
    return "0.00%";
  }

  const sign = percentage >= 0 ? "+" : "";
  return `${sign}${parseFloat(percentage).toFixed(decimals)}%`;
};

// 货币颜色主题
export const getCurrencyColor = (currency) => {
  const colors = {
    USD: "text-green-600",
    EUR: "text-blue-600",
    GBP: "text-purple-600",
    JPY: "text-red-600",
    CNY: "text-yellow-600",
    CAD: "text-red-500",
    AUD: "text-orange-600",
    NZD: "text-cyan-600",
    CHF: "text-gray-600",
    HKD: "text-pink-600",
    SGD: "text-teal-600",
    KRW: "text-indigo-600",
    INR: "text-orange-500",
  };

  return colors[currency] || "text-gray-600";
};

// 货币背景颜色
export const getCurrencyBgColor = (currency) => {
  const colors = {
    USD: "bg-green-100",
    EUR: "bg-blue-100",
    GBP: "bg-purple-100",
    JPY: "bg-red-100",
    CNY: "bg-yellow-100",
    CAD: "bg-red-50",
    AUD: "bg-orange-100",
    NZD: "bg-cyan-100",
    CHF: "bg-gray-100",
    HKD: "bg-pink-100",
    SGD: "bg-teal-100",
    KRW: "bg-indigo-100",
    INR: "bg-orange-50",
  };

  return colors[currency] || "bg-gray-100";
};

// 默认导出
export default {
  SUPPORTED_CURRENCIES,
  formatCurrency,
  getCurrencySymbol,
  getCurrencyName,
  getCurrencyFlag,
  getCurrencyOptions,
  parseCurrencyAmount,
  isValidCurrency,
  convertCurrency,
  formatExchangeRate,
  calculatePercentageChange,
  formatPercentage,
  getCurrencyColor,
  getCurrencyBgColor,
};
// 获取货币信息
export const getCurrencyInfo = (currency) => {
  return (
    SUPPORTED_CURRENCIES[currency] || {
      name: currency,
      symbol: currency,
      flag: "🏳️",
    }
  );
};

// 获取常用货币列表
export const getCommonCurrencies = () => {
  const commonCurrencies = ["USD", "EUR", "GBP", "JPY", "CNY", "HKD", "NZD"];

  return commonCurrencies.map((code) => ({
    code,
    ...SUPPORTED_CURRENCIES[code],
  }));
};
