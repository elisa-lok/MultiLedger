import React, { useState, useEffect } from "react";
import { Button, Input, Select } from "../common";
import { CurrencySelector } from "../currency";
import { getCommonCurrencies } from "../../utils/currency";

const TransactionSearch = ({
  onSearch,
  onCancel,
  initialSearchParams = {},
  className = "",
}) => {
  const [searchParams, setSearchParams] = useState({
    type: "",
    category: "",
    currency: "",
    account_id: "",
    start_date: "",
    end_date: "",
    min_amount: "",
    max_amount: "",
    description: "",
    tags: "",
    sort_by: "date",
    sort_order: "desc",
    ...initialSearchParams,
  });
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // 交易类型选项
  const transactionTypeOptions = [
    { value: "", label: t("transactions.filters.allTypes", "所有类型") },
    { value: "income", label: "收入" },
    { value: "expense", label: "支出" },
    { value: "transfer", label: "转账" },
  ];

  // 常用分类选项
  const categoryOptions = [
    { value: "", label: t("transactions.filters.allCategories", "所有分类") },
    { value: "餐饮", label: "餐饮" },
    { value: "交通", label: "交通" },
    { value: "购物", label: "购物" },
    { value: "娱乐", label: "娱乐" },
    { value: "医疗", label: "医疗" },
    { value: "教育", label: "教育" },
    { value: "房租", label: "房租" },
    { value: "水电费", label: "水电费" },
    { value: "工资", label: "工资" },
    { value: "奖金", label: "奖金" },
    { value: "投资收益", label: "投资收益" },
  ];

  // 排序选项
  const sortOptions = [
    { value: "date", label: "按日期" },
    { value: "amount", label: "按金额" },
    { value: "category", label: "按分类" },
    { value: "created_at", label: "按创建时间" },
  ];

  // 排序方向选项
  const sortOrderOptions = [
    { value: "desc", label: "降序" },
    { value: "asc", label: "升序" },
  ];

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/accounts");
      if (response.ok) {
        const data = await response.json();
        setAccounts(data.data || []);
      }
    } catch (error) {
      console.error("获取账户列表失败:", error);
    }
  };

  const validateSearchParams = () => {
    const newErrors = {};

    // 验证日期范围
    if (searchParams.start_date && searchParams.end_date) {
      if (new Date(searchParams.start_date) > new Date(searchParams.end_date)) {
        newErrors.end_date = "结束日期不能早于开始日期";
      }
    }

    // 验证金额范围
    if (searchParams.min_amount && searchParams.max_amount) {
      const minAmount = parseFloat(searchParams.min_amount);
      const maxAmount = parseFloat(searchParams.max_amount);
      if (!isNaN(minAmount) && !isNaN(maxAmount) && minAmount > maxAmount) {
        newErrors.max_amount = "最大金额不能小于最小金额";
      }
    }

    // 验证金额格式
    if (
      searchParams.min_amount &&
      (isNaN(parseFloat(searchParams.min_amount)) ||
        parseFloat(searchParams.min_amount) < 0)
    ) {
      newErrors.min_amount = "请输入有效的最小金额";
    }

    if (
      searchParams.max_amount &&
      (isNaN(parseFloat(searchParams.max_amount)) ||
        parseFloat(searchParams.max_amount) < 0)
    ) {
      newErrors.max_amount = "请输入有效的最大金额";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleParamChange = (field, value) => {
    setSearchParams((prev) => ({
      ...prev,
      [field]: value,
    }));

    // 清除对应字段的错误
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const handleAmountChange = (field, value) => {
    // 只允许数字和小数点
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      handleParamChange(field, value);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!validateSearchParams()) {
      return;
    }

    setLoading(true);

    try {
      // 过滤掉空值
      const filteredParams = Object.entries(searchParams).reduce(
        (acc, [key, value]) => {
          if (value !== "") {
            acc[key] = value;
          }
          return acc;
        },
        {}
      );

      await onSearch(filteredParams);
    } catch (error) {
      console.error("搜索失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSearchParams({
      type: "",
      category: "",
      currency: "",
      account_id: "",
      start_date: "",
      end_date: "",
      min_amount: "",
      max_amount: "",
      description: "",
      tags: "",
      sort_by: "date",
      sort_order: "desc",
    });
    setErrors({});
  };

  const getAccountOptions = () => {
    return [
      { value: "", label: "所有账户" },
      ...accounts.map((account) => ({
        value: account.id,
        label: account.name,
      })),
    ];
  };

  const getCurrencyOptions = () => {
    return [
      { value: "", label: "所有货币" },
      ...getCommonCurrencies().map((currency) => ({
        value: currency.code,
        label: `${currency.flag} ${currency.code} - ${currency.name}`,
      })),
    ];
  };

  const getQuickDateRanges = () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(today.getDate() - today.getDay());

    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const lastMonthStart = new Date(
      today.getFullYear(),
      today.getMonth() - 1,
      1
    );
    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

    const thisYearStart = new Date(today.getFullYear(), 0, 1);

    return [
      {
        label: "今天",
        start: today.toISOString().split("T")[0],
        end: today.toISOString().split("T")[0],
      },
      {
        label: "昨天",
        start: yesterday.toISOString().split("T")[0],
        end: yesterday.toISOString().split("T")[0],
      },
      {
        label: "本周",
        start: thisWeekStart.toISOString().split("T")[0],
        end: today.toISOString().split("T")[0],
      },
      {
        label: "本月",
        start: thisMonthStart.toISOString().split("T")[0],
        end: today.toISOString().split("T")[0],
      },
      {
        label: "上月",
        start: lastMonthStart.toISOString().split("T")[0],
        end: lastMonthEnd.toISOString().split("T")[0],
      },
      {
        label: "今年",
        start: thisYearStart.toISOString().split("T")[0],
        end: today.toISOString().split("T")[0],
      },
    ];
  };

  const handleQuickDateRange = (dateRange) => {
    setSearchParams((prev) => ({
      ...prev,
      start_date: dateRange.start,
      end_date: dateRange.end,
    }));
  };

  const getActiveParamsCount = () => {
    return Object.values(searchParams).filter(
      (value) => value !== "" && value !== "date" && value !== "desc"
    ).length;
  };

  return (
    <div className={`space-y-6 ${className}`}>
      <form onSubmit={handleSearch} className="space-y-6">
        {/* 基础搜索条件 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="交易类型"
            value={searchParams.type}
            onChange={(e) => handleParamChange("type", e.target.value)}
            options={transactionTypeOptions}
          />

          <Select
            label="分类"
            value={searchParams.category}
            onChange={(e) => handleParamChange("category", e.target.value)}
            options={categoryOptions}
          />

          <Select
            label="账户"
            value={searchParams.account_id}
            onChange={(e) => handleParamChange("account_id", e.target.value)}
            options={getAccountOptions()}
          />

          <Select
            label="货币"
            value={searchParams.currency}
            onChange={(e) => handleParamChange("currency", e.target.value)}
            options={getCurrencyOptions()}
          />
        </div>

        {/* 快速日期选择 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            快速日期范围
          </label>
          <div className="flex flex-wrap gap-2">
            {getQuickDateRanges().map((dateRange, index) => (
              <Button
                key={index}
                type="button"
                onClick={() => handleQuickDateRange(dateRange)}
                variant="outline"
                size="sm"
                className={
                  searchParams.start_date === dateRange.start &&
                  searchParams.end_date === dateRange.end
                    ? "bg-blue-50 border-blue-300 text-blue-700"
                    : ""
                }
              >
                {dateRange.label}
              </Button>
            ))}
          </div>
        </div>

        {/* 日期范围 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="开始日期"
            type="date"
            value={searchParams.start_date}
            onChange={(e) => handleParamChange("start_date", e.target.value)}
          />

          <Input
            label="结束日期"
            type="date"
            value={searchParams.end_date}
            onChange={(e) => handleParamChange("end_date", e.target.value)}
            error={errors.end_date}
          />
        </div>

        {/* 金额范围 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="最小金额"
            type="text"
            value={searchParams.min_amount}
            onChange={(e) => handleAmountChange("min_amount", e.target.value)}
            placeholder="0.00"
            error={errors.min_amount}
          />

          <Input
            label="最大金额"
            type="text"
            value={searchParams.max_amount}
            onChange={(e) => handleAmountChange("max_amount", e.target.value)}
            placeholder="0.00"
            error={errors.max_amount}
          />
        </div>

        {/* 描述和标签搜索 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="描述搜索"
            type="text"
            value={searchParams.description}
            onChange={(e) => handleParamChange("description", e.target.value)}
            placeholder="搜索交易描述..."
          />

          <Input
            label="标签搜索"
            type="text"
            value={searchParams.tags}
            onChange={(e) => handleParamChange("tags", e.target.value)}
            placeholder="搜索标签，多个标签用逗号分隔"
          />
        </div>

        {/* 排序选项 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="排序字段"
            value={searchParams.sort_by}
            onChange={(e) => handleParamChange("sort_by", e.target.value)}
            options={sortOptions}
          />

          <Select
            label="排序方向"
            value={searchParams.sort_order}
            onChange={(e) => handleParamChange("sort_order", e.target.value)}
            options={sortOrderOptions}
          />
        </div>

        {/* 搜索摘要 */}
        {getActiveParamsCount() > 0 && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-blue-800 text-sm">
              <strong>搜索条件:</strong> {getActiveParamsCount()}{" "}
              个筛选条件已设置
            </p>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="flex space-x-3 pt-4">
          <Button
            type="button"
            onClick={handleReset}
            variant="outline"
            className="flex-1"
            disabled={loading}
          >
            重置
          </Button>
          <Button
            type="button"
            onClick={onCancel}
            variant="outline"
            className="flex-1"
            disabled={loading}
          >
            取消
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            loading={loading}
            disabled={loading}
          >
            搜索
          </Button>
        </div>
      </form>

      {/* 搜索提示 */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-900 mb-2">搜索提示</h4>
        <ul className="text-gray-700 text-sm space-y-1">
          <li>• 可以单独使用任一搜索条件，也可以组合使用</li>
          <li>• 描述搜索支持模糊匹配</li>
          <li>• 标签搜索支持多个标签，用逗号分隔</li>
          <li>• 金额范围支持小数，留空表示不限制</li>
          <li>• 日期范围留空表示不限制时间</li>
        </ul>
      </div>
    </div>
  );
};

export default TransactionSearch;
