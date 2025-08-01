import React, { useState, useEffect } from "react";
import { Button, Select } from "../common";
import { getCommonCurrencies } from "../../utils/currency";

const StatisticsFilter = ({
  filters,
  onFiltersChange,
  accounts = [],
  className = "",
}) => {
  const [localFilters, setLocalFilters] = useState(filters);
  const [isExpanded, setIsExpanded] = useState(false);

  // 日期范围选项
  const dateRangeOptions = [
    { value: "7d", label: "最近7天" },
    { value: "30d", label: "最近30天" },
    { value: "90d", label: "最近90天" },
    { value: "1y", label: "最近1年" },
    { value: "custom", label: "自定义范围" },
  ];

  // 交易类型选项
  const transactionTypeOptions = [
    { value: "income", label: "收入" },
    { value: "expense", label: "支出" },
    { value: "transfer", label: "转账" },
  ];

  // 常用分类选项
  const categoryOptions = [
    "餐饮",
    "交通",
    "购物",
    "娱乐",
    "医疗",
    "教育",
    "房租",
    "水电费",
    "工资",
    "奖金",
    "投资收益",
    "兼职收入",
    "其他收入",
    "其他支出",
  ];

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleFilterChange = (field, value) => {
    const newFilters = {
      ...localFilters,
      [field]: value,
    };
    setLocalFilters(newFilters);
  };

  const handleMultiSelectChange = (field, value, checked) => {
    const currentValues = localFilters[field] || [];
    let newValues;

    if (checked) {
      newValues = [...currentValues, value];
    } else {
      newValues = currentValues.filter((v) => v !== value);
    }

    handleFilterChange(field, newValues);
  };

  const handleApplyFilters = () => {
    onFiltersChange(localFilters);
  };

  const handleResetFilters = () => {
    const resetFilters = {
      dateRange: "30d",
      startDate: "",
      endDate: "",
      accountIds: [],
      currencies: [],
      transactionTypes: [],
      categories: [],
    };
    setLocalFilters(resetFilters);
    onFiltersChange(resetFilters);
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (localFilters.dateRange !== "30d") count++;
    if (localFilters.accountIds?.length > 0) count++;
    if (localFilters.currencies?.length > 0) count++;
    if (localFilters.transactionTypes?.length > 0) count++;
    if (localFilters.categories?.length > 0) count++;
    return count;
  };

  const getAccountOptions = () => {
    return accounts.map((account) => ({
      value: account.id,
      label: account.name,
    }));
  };

  const getCurrencyOptions = () => {
    return getCommonCurrencies().map((currency) => ({
      value: currency.code,
      label: `${currency.flag} ${currency.code} - ${currency.name}`,
    }));
  };

  const getQuickDateRanges = () => {
    const today = new Date();
    const ranges = [
      {
        label: "今天",
        value: "today",
        start: today.toISOString().split("T")[0],
        end: today.toISOString().split("T")[0],
      },
      {
        label: "本周",
        value: "thisWeek",
        start: new Date(today.setDate(today.getDate() - today.getDay()))
          .toISOString()
          .split("T")[0],
        end: new Date().toISOString().split("T")[0],
      },
      {
        label: "本月",
        value: "thisMonth",
        start: new Date(today.getFullYear(), today.getMonth(), 1)
          .toISOString()
          .split("T")[0],
        end: new Date().toISOString().split("T")[0],
      },
      {
        label: "本年",
        value: "thisYear",
        start: new Date(today.getFullYear(), 0, 1).toISOString().split("T")[0],
        end: new Date().toISOString().split("T")[0],
      },
    ];

    return ranges;
  };

  const handleQuickDateRange = (range) => {
    handleFilterChange("dateRange", "custom");
    handleFilterChange("startDate", range.start);
    handleFilterChange("endDate", range.end);
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-medium text-gray-900">筛选条件</h3>
          {getActiveFiltersCount() > 0 && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {getActiveFiltersCount()} 个筛选条件
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <Button
            onClick={() => setIsExpanded(!isExpanded)}
            variant="outline"
            size="sm"
          >
            {isExpanded ? "收起" : "展开"}
            <svg
              className={`w-4 h-4 ml-1 transition-transform ${
                isExpanded ? "rotate-180" : ""
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </Button>
          <Button onClick={handleResetFilters} variant="outline" size="sm">
            重置
          </Button>
          <Button onClick={handleApplyFilters} variant="primary" size="sm">
            应用
          </Button>
        </div>
      </div>

      {/* 基础筛选（始终显示） */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Select
          label="时间范围"
          value={localFilters.dateRange}
          onChange={(e) => handleFilterChange("dateRange", e.target.value)}
          options={dateRangeOptions}
        />

        {localFilters.dateRange === "custom" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                开始日期
              </label>
              <input
                type="date"
                value={localFilters.startDate}
                onChange={(e) =>
                  handleFilterChange("startDate", e.target.value)
                }
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                结束日期
              </label>
              <input
                type="date"
                value={localFilters.endDate}
                onChange={(e) => handleFilterChange("endDate", e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </>
        )}
      </div>

      {/* 快速日期选择 */}
      {localFilters.dateRange === "custom" && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            快速选择
          </label>
          <div className="flex flex-wrap gap-2">
            {getQuickDateRanges().map((range) => (
              <Button
                key={range.value}
                onClick={() => handleQuickDateRange(range)}
                variant="outline"
                size="sm"
                className={
                  localFilters.startDate === range.start &&
                  localFilters.endDate === range.end
                    ? "bg-blue-50 border-blue-300 text-blue-700"
                    : ""
                }
              >
                {range.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* 高级筛选（可展开） */}
      {isExpanded && (
        <div className="space-y-6 pt-4 border-t border-gray-200">
          {/* 账户筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              账户
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-32 overflow-y-auto">
              {getAccountOptions().map((account) => (
                <label
                  key={account.value}
                  className="flex items-center space-x-2"
                >
                  <input
                    type="checkbox"
                    checked={
                      localFilters.accountIds?.includes(account.value) || false
                    }
                    onChange={(e) =>
                      handleMultiSelectChange(
                        "accountIds",
                        account.value,
                        e.target.checked
                      )
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 truncate">
                    {account.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 货币筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              货币
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {getCurrencyOptions().map((currency) => (
                <label
                  key={currency.value}
                  className="flex items-center space-x-2"
                >
                  <input
                    type="checkbox"
                    checked={
                      localFilters.currencies?.includes(currency.value) || false
                    }
                    onChange={(e) =>
                      handleMultiSelectChange(
                        "currencies",
                        currency.value,
                        e.target.checked
                      )
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">
                    {currency.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 交易类型筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              交易类型
            </label>
            <div className="flex flex-wrap gap-4">
              {transactionTypeOptions.map((type) => (
                <label key={type.value} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={
                      localFilters.transactionTypes?.includes(type.value) ||
                      false
                    }
                    onChange={(e) =>
                      handleMultiSelectChange(
                        "transactionTypes",
                        type.value,
                        e.target.checked
                      )
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{type.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 分类筛选 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              分类
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-32 overflow-y-auto">
              {categoryOptions.map((category) => (
                <label key={category} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={
                      localFilters.categories?.includes(category) || false
                    }
                    onChange={(e) =>
                      handleMultiSelectChange(
                        "categories",
                        category,
                        e.target.checked
                      )
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{category}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 筛选摘要 */}
      {getActiveFiltersCount() > 0 && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-blue-800 text-sm">
            <strong>当前筛选:</strong>
            {localFilters.dateRange !== "30d" &&
              ` 时间: ${
                dateRangeOptions.find(
                  (opt) => opt.value === localFilters.dateRange
                )?.label
              }`}
            {localFilters.accountIds?.length > 0 &&
              ` 账户: ${localFilters.accountIds.length}个`}
            {localFilters.currencies?.length > 0 &&
              ` 货币: ${localFilters.currencies.length}种`}
            {localFilters.transactionTypes?.length > 0 &&
              ` 类型: ${localFilters.transactionTypes.length}种`}
            {localFilters.categories?.length > 0 &&
              ` 分类: ${localFilters.categories.length}个`}
          </p>
        </div>
      )}
    </div>
  );
};

export default StatisticsFilter;
