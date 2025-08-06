import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../components/Toast";
import exchangeRateService, {
  BASE_CURRENCY,
} from "../services/exchangeRateService";

// API base URL
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

// Utility function to translate dashboard content
const useDashboardContentTranslation = () => {
  const { t } = useTranslation();

  // Mapping from Chinese content to English keys
  const chineseToEnglishKeyMap = {
    // Account types
    现金: "cash",
    银行卡: "bankCard",
    信用卡: "creditCard",
    储蓄账户: "savings",
    支票账户: "checking",
    投资账户: "investment",

    // Transaction categories (reuse from categories mapping)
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
    其他收入: "other income",
    支出: "expense",
    未分类: "uncategorized",

    // Common variations
    工资收入: "salary",
    薪水: "salary",
    交通费: "transport",
    出行: "transport",
    吃饭: "food",
    用餐: "food",
    购买: "shopping",
    消费: "shopping",
  };

  const translateContent = (content, contentType = "general") => {
    if (!content) return "";

    // First, try to find English key for Chinese content
    const englishKey = chineseToEnglishKeyMap[content];
    if (englishKey) {
      return t(`dashboard.content.${englishKey}`, content);
    }

    // Try category-specific translation
    if (contentType === "category") {
      const categoryTranslation = t(`categories.names.${content}`, content);
      if (categoryTranslation !== content) {
        return categoryTranslation;
      }
    }

    // Try account-specific translation
    if (contentType === "account") {
      const accountTranslation = t(`accounts.names.${content}`, content);
      if (accountTranslation !== content) {
        return accountTranslation;
      }
    }

    // If no translation found, return original content
    return content;
  };

  return { translateContent };
};

const Dashboard = () => {
  const { t } = useTranslation();
  const { showError } = useToast();
  const { translateContent } = useDashboardContentTranslation();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    totalAssets: 0,
    monthlyIncome: 0,
    monthlyExpense: 0,
    accountCount: 0,
    transactionCount: 0,
    recentTransactions: [],
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadAccountSummary(),
        loadMonthlyStats(),
        loadRecentTransactions(),
      ]);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadAccountSummary = async () => {
    try {
      const token = localStorage.getItem("token");

      // Get account list to calculate total assets
      const accountsResponse = await fetch(`${API_BASE_URL}/accounts`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (accountsResponse.ok) {
        const accountsData = await accountsResponse.json();
        const accounts = accountsData.data || [];

        // Calculate total assets (convert to base currency)
        await exchangeRateService.getExchangeRates();
        const totalAssets = accounts.reduce((sum, account) => {
          const convertedBalance = exchangeRateService.convertCurrency(
            account.balance || 0,
            account.currency || BASE_CURRENCY,
            BASE_CURRENCY
          );
          return sum + convertedBalance;
        }, 0);

        setDashboardData((prev) => ({
          ...prev,
          totalAssets,
          accountCount: accounts.length,
        }));
      }
    } catch (error) {
      console.error("Failed to load account summary:", error);
    }
  };

  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const loadMonthlyStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const startDateStr = formatLocalDate(startOfMonth);
      const endDateStr = formatLocalDate(endOfMonth);

      // Get monthly income
      const incomeResponse = await fetch(
        `${API_BASE_URL}/transactions/search?type=income&start_date=${startDateStr}&end_date=${endDateStr}&page_size=1000`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      // Get monthly expense
      const expenseResponse = await fetch(
        `${API_BASE_URL}/transactions/search?type=expense&start_date=${startDateStr}&end_date=${endDateStr}&page_size=1000`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      let monthlyIncome = 0;
      let monthlyExpense = 0;

      // Get exchange rates
      await exchangeRateService.getExchangeRates();

      if (incomeResponse.ok) {
        const incomeData = await incomeResponse.json();
        monthlyIncome = (incomeData.data || []).reduce((sum, transaction) => {
          const convertedAmount = exchangeRateService.convertCurrency(
            transaction.amount,
            transaction.currency || BASE_CURRENCY,
            BASE_CURRENCY
          );
          return sum + convertedAmount;
        }, 0);
      }

      if (expenseResponse.ok) {
        const expenseData = await expenseResponse.json();
        monthlyExpense = (expenseData.data || []).reduce((sum, transaction) => {
          const convertedAmount = exchangeRateService.convertCurrency(
            transaction.amount,
            transaction.currency || BASE_CURRENCY,
            BASE_CURRENCY
          );
          return sum + convertedAmount;
        }, 0);
      }

      setDashboardData((prev) => ({
        ...prev,
        monthlyIncome,
        monthlyExpense,
      }));
    } catch (error) {
      console.error("Failed to load monthly statistics:", error);
    }
  };

  const loadRecentTransactions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/transactions/search?page=1&page_size=5&sort_by=date&sort_order=desc`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setDashboardData((prev) => ({
          ...prev,
          recentTransactions: data.data || [],
          transactionCount: data.pagination?.total || 0,
        }));
      }
    } catch (error) {
      console.error("Failed to load recent transactions:", error);
    }
  };

  const formatCurrency = (amount, currency = BASE_CURRENCY) => {
    return exchangeRateService.formatCurrency(amount, currency);
  };

  const getTransactionTypeColor = (type) => {
    switch (type) {
      case "income":
        return "text-green-600";
      case "expense":
        return "text-red-600";
      case "transfer":
        return "text-blue-600";
      default:
        return "text-gray-600";
    }
  };

  const getTransactionTypeLabel = (type) => {
    switch (type) {
      case "income":
        return t("transactions.types.income");
      case "expense":
        return t("transactions.types.expense");
      case "transfer":
        return t("transactions.types.transfer");
      default:
        return type;
    }
  };

  const getCategoryLabel = (category) => {
    return translateContent(category, "category");
  };

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          {t("dashboard.title")}
        </h1>
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow p-6">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {t("dashboard.title", "仪表板")}
        </h1>
        <button
          onClick={loadDashboardData}
          className="px-4 py-2 text-sm text-blue-600 hover:text-blue-800 transition-colors"
        >
          🔄 {t("common.refresh", "刷新")}
        </button>
      </div>

      {/* Statistics cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">
                {t("dashboard.totalAssets", "总资产")}
              </h3>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(dashboardData.totalAssets)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 11l5-5m0 0l5 5m-5-5v12"
                />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">
                {t("dashboard.monthlyIncome", "本月收入")}
              </h3>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(dashboardData.monthlyIncome)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-red-100 text-red-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 13l-5 5m0 0l-5-5m5 5V6"
                />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">
                {t("dashboard.monthlyExpense", "本月支出")}
              </h3>
              <p className="text-2xl font-bold text-red-600">
                {formatCurrency(dashboardData.monthlyExpense)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            {t("dashboard.recentTransactions", "最近交易")}
          </h3>
        </div>
        <div className="p-6">
          {dashboardData.recentTransactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {t("transactions.noTransactions", "暂无交易记录")}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {dashboardData.recentTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        transaction.type === "income"
                          ? "bg-green-500"
                          : transaction.type === "expense"
                          ? "bg-red-500"
                          : "bg-blue-500"
                      }`}
                    ></div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {getCategoryLabel(transaction.category)}
                      </p>
                      <p className="text-sm text-gray-500">
                        {getTransactionTypeLabel(transaction.type)} •{" "}
                        {new Date(transaction.date).toLocaleDateString(
                          t("common.locale", "zh-CN")
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-medium ${getTransactionTypeColor(
                        transaction.type
                      )}`}
                    >
                      {transaction.type === "expense" ? "-" : "+"}
                      {formatCurrency(transaction.amount, transaction.currency)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
