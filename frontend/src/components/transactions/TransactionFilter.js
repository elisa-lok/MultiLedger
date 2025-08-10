import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../../hooks/useCategoryTranslation";
import { Button, Input, Select } from "../common";
import {
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_NAMES,
} from "../../services/transactionService";
import { getCategories } from "../../services/categoryService";
import { getMembers } from "../../services/memberService";

const TransactionFilter = ({
  onFilter,
  accounts = [],
  initialFilters = {},
}) => {
  const { t } = useTranslation();
  const { getCategoryDisplayName } = useCategoryTranslation();
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    account_id: "",
    member_id: "",
    start_date: "",
    end_date: "",
    min_amount: "",
    max_amount: "",
    description: "",
    ...initialFilters,
  });

  const [categories, setCategories] = useState([]);
  const [members, setMembers] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    loadCategories();
    loadMembers();
  }, []);

  const loadCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.data || []);
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  };

  const loadMembers = async () => {
    try {
      const response = await getMembers(true);
      setMembers(response.data || []);
    } catch (error) {
      console.error("Failed to load members:", error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Filter out empty values
    const activeFilters = Object.entries(filters).reduce(
      (acc, [key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
          acc[key] = value;
        }
        return acc;
      },
      {}
    );

    onFilter(activeFilters);
  };

  const handleReset = () => {
    const resetFilters = {
      type: "",
      category: "",
      account_id: "",
      member_id: "",
      start_date: "",
      end_date: "",
      min_amount: "",
      max_amount: "",
      description: "",
    };
    setFilters(resetFilters);
    onFilter({});
  };

  const typeOptions = [
    { value: "", label: t("transactions.filters.allTypes", "所有类型") },
    ...Object.entries(TRANSACTION_TYPE_NAMES).map(([value, label]) => ({
      value,
      label: t(`transactions.types.${value}`, label),
    })),
  ];

  // Function to translate category names
  const translateCategoryName = (categoryName) => {
    // Mapping from Chinese category names to English keys
    const chineseToEnglishKeyMap = {
      工资: "salary",
      交通: "transport",
      餐饮: "food",
      购物: "shopping",
      娱乐: "entertainment",
      医疗: "medical",
      教育: "education",
      住房: "housing",
      通讯: "communication",
      投资: "investment",
      转账: "transfer",
      其他: "other",
      收入: "income",
      支出: "expense",
      未分类: "uncategorized",
      奖金: "bonus",
      兼职: "partTime",
      投资收益: "investmentIncome",
      其他收入: "otherIncome",
      生活费: "livingExpenses",
      房租: "rent",
      水电费: "utilities",
      网费: "internet",
      手机费: "mobile",
      保险: "insurance",
      服装: "clothing",
      美容: "beauty",
      健身: "fitness",
      旅游: "travel",
      礼品: "gifts",
      慈善: "charity",
      税费: "taxes",
      维修: "maintenance",
      其他支出: "otherExpenses",
    };

    const englishKey = chineseToEnglishKeyMap[categoryName];
    if (englishKey) {
      return t(`categories.names.${englishKey}`, categoryName);
    }

    // Try direct translation
    const translatedName = t(`categories.names.${categoryName}`, categoryName);
    return translatedName !== categoryName ? translatedName : categoryName;
  };

  const categoryOptions = [
    { value: "", label: t("transactions.filters.allCategories", "所有分类") },
    ...categories.map((category) => ({
      value: category.name,
      label: category.icon
        ? `${category.icon} ${getCategoryDisplayName(category.name)}`
        : getCategoryDisplayName(category.name),
    })),
  ];

  const accountOptions = [
    { value: "", label: t("transactions.filters.allAccounts", "所有账户") },
    ...accounts.map((account) => ({
      value: account.id,
      label: `${account.name} (${account.currency})`,
    })),
  ];

  const memberOptions = [
    { value: "", label: t("transactions.filters.allMembers", "全部成员") },
    ...members.map((member) => ({
      value: member.id,
      label: member.name,
    })),
  ];

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">
          {t("common.filter", "筛选")}
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced
            ? t("common.collapse", "收起")
            : t("transactions.advancedFilter", "高级筛选")}
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select
            label={t("transactions.type", "类型")}
            name="type"
            value={filters.type}
            onChange={handleChange}
            options={typeOptions}
          />

          <Select
            label={t("transactions.category", "分类")}
            name="category"
            value={filters.category}
            onChange={handleChange}
            options={categoryOptions}
          />

          <Select
            label={t("transactions.account", "账户")}
            name="account_id"
            value={filters.account_id}
            onChange={handleChange}
            options={accountOptions}
          />

          <Select
            label={t("transactions.member", "成员")}
            name="member_id"
            value={filters.member_id}
            onChange={handleChange}
            options={memberOptions}
          />
        </div>

        {/* Advanced filters */}
        {showAdvanced && (
          <div className="space-y-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={t("transactions.startDate", "开始日期")}
                type="date"
                name="start_date"
                value={filters.start_date}
                onChange={handleChange}
              />

              <Input
                label={t("transactions.endDate", "结束日期")}
                type="date"
                name="end_date"
                value={filters.end_date}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={t("transactions.minAmount", "最小金额")}
                type="number"
                name="min_amount"
                value={filters.min_amount}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
              />

              <Input
                label={t("transactions.maxAmount", "最大金额")}
                type="number"
                name="max_amount"
                value={filters.max_amount}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
              />
            </div>

            <Input
              label={t("transactions.descriptionKeyword", "备注关键词")}
              name="description"
              value={filters.description}
              onChange={handleChange}
              placeholder={t("transactions.searchDescription", "搜索备注内容")}
            />
          </div>
        )}

        {/* Action buttons */}
        <div className="flex justify-end space-x-3 pt-4">
          <Button type="button" variant="outline" onClick={handleReset}>
            {t("common.clear")}
          </Button>
          <Button type="submit">{t("common.filter")}</Button>
        </div>
      </form>
    </div>
  );
};

export default TransactionFilter;
