import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../hooks/useCategoryTranslation";
import { Button, Select } from "../components/common";
import { useToast } from "../components/Toast";
import { TrendChart, CategoryChart } from "../components/charts";
import exchangeRateService, {
  BASE_CURRENCY,
} from "../services/exchangeRateService";

// API base URL
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

const Statistics = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const { getCategoryDisplayName } = useCategoryTranslation();
  const [loading, setLoading] = useState(true);

  const getCategoryLabel = (category) => {
    return getCategoryDisplayName(category);
  };
  const [statisticsData, setStatisticsData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netIncome: 0,
    transactionCount: 0,
    categoryStats: [],
    monthlyTrends: [],
    recentTransactions: [],
  });
  const [dateRange, setDateRange] = useState("30d");
  const [refreshing, setRefreshing] = useState(false);
  const [chartType, setChartType] = useState("line");
  const [categoryChartType, setCategoryChartType] = useState("doughnut");

  useEffect(() => {
    fetchStatisticsData();
  }, [dateRange]);

  const fetchStatisticsData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadTransactionStats(),
        loadCategoryStats(),
        loadMonthlyTrends(),
        loadRecentTransactions(),
      ]);
    } catch (error) {
      console.error("Failed to load statistics data:", error);
      showError(
        t("messages.error.loadFailed", "数据加载失败") + ": " + error.message
      );
    } finally {
      setLoading(false);
    }
  };

  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getDateRange = () => {
    const now = new Date();
    let startDate,
      endDate = now;

    switch (dateRange) {
      case "7d":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "1y":
        startDate = new Date(
          now.getFullYear() - 1,
          now.getMonth(),
          now.getDate()
        );
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    return {
      startDate: formatLocalDate(startDate),
      endDate: formatLocalDate(endDate),
    };
  };

  const loadTransactionStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const { startDate, endDate } = getDateRange();

      // Get exchange rates
      await exchangeRateService.getExchangeRates();

      // Get income statistics
      const incomeResponse = await fetch(
        `${API_BASE_URL}/transactions/search?type=income&start_date=${startDate}&end_date=${endDate}&page_size=1000`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      // Get expense statistics
      const expenseResponse = await fetch(
        `${API_BASE_URL}/transactions/search?type=expense&start_date=${startDate}&end_date=${endDate}&page_size=1000`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      let totalIncome = 0;
      let totalExpense = 0;
      let transactionCount = 0;

      if (incomeResponse.ok) {
        const incomeData = await incomeResponse.json();
        const incomeTransactions = incomeData.data || [];
        // Calculate total income after converting to base currency
        totalIncome = incomeTransactions.reduce((sum, t) => {
          const convertedAmount = exchangeRateService.convertCurrency(
            t.amount || 0,
            t.currency || BASE_CURRENCY,
            BASE_CURRENCY
          );
          return sum + convertedAmount;
        }, 0);
        transactionCount += incomeTransactions.length;
      }

      if (expenseResponse.ok) {
        const expenseData = await expenseResponse.json();
        const expenseTransactions = expenseData.data || [];
        // Calculate total expense after converting to base currency
        totalExpense = expenseTransactions.reduce((sum, t) => {
          const convertedAmount = exchangeRateService.convertCurrency(
            t.amount || 0,
            t.currency || BASE_CURRENCY,
            BASE_CURRENCY
          );
          return sum + convertedAmount;
        }, 0);
        transactionCount += expenseTransactions.length;
      }

      setStatisticsData((prev) => ({
        ...prev,
        totalIncome,
        totalExpense,
        netIncome: totalIncome - totalExpense,
        transactionCount,
      }));
    } catch (error) {
      console.error("加载交易统计失败:", error);
    }
  };

  const loadCategoryStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const { startDate, endDate } = getDateRange();

      const response = await fetch(
        `${API_BASE_URL}/transactions/search?start_date=${startDate}&end_date=${endDate}&page_size=1000`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        const transactions = data.data || [];

        // 按分类统计（转换为基础货币）
        const categoryGroups = {};
        transactions.forEach((transaction) => {
          const category =
            transaction.category || t("categories.未分类", "未分类");
          if (!categoryGroups[category]) {
            categoryGroups[category] = {
              name: category,
              amount: 0,
              count: 0,
              type: transaction.type,
            };
          }
          // 转换为基础货币
          const convertedAmount = exchangeRateService.convertCurrency(
            transaction.amount || 0,
            transaction.currency || BASE_CURRENCY,
            BASE_CURRENCY
          );
          categoryGroups[category].amount += convertedAmount;
          categoryGroups[category].count += 1;
        });

        const categoryStats = Object.values(categoryGroups)
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 10); // 只显示前10个分类

        setStatisticsData((prev) => ({
          ...prev,
          categoryStats,
        }));
      }
    } catch (error) {
      console.error("加载分类统计失败:", error);
    }
  };

  const loadMonthlyTrends = async () => {
    try {
      const token = localStorage.getItem("token");
      const now = new Date();
      const monthlyTrends = [];

      // 获取过去6个月的数据
      for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
        const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);

        // 使用本地时间格式化日期，避免时区问题
        const formatLocalDate = (date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          return `${year}-${month}-${day}`;
        };

        const startDateStr = formatLocalDate(startDate);
        const endDateStr = formatLocalDate(endDate);

        const [incomeRes, expenseRes] = await Promise.all([
          fetch(
            `${API_BASE_URL}/transactions/search?type=income&start_date=${startDateStr}&end_date=${endDateStr}&page_size=1000`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }
          ),
          fetch(
            `${API_BASE_URL}/transactions/search?type=expense&start_date=${startDateStr}&end_date=${endDateStr}&page_size=1000`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }
          ),
        ]);

        let income = 0;
        let expense = 0;

        if (incomeRes.ok) {
          const incomeData = await incomeRes.json();
          income = (incomeData.data || []).reduce((sum, t) => {
            const convertedAmount = exchangeRateService.convertCurrency(
              t.amount || 0,
              t.currency || BASE_CURRENCY,
              BASE_CURRENCY
            );
            return sum + convertedAmount;
          }, 0);
        }

        if (expenseRes.ok) {
          const expenseData = await expenseRes.json();
          expense = (expenseData.data || []).reduce((sum, t) => {
            const convertedAmount = exchangeRateService.convertCurrency(
              t.amount || 0,
              t.currency || BASE_CURRENCY,
              BASE_CURRENCY
            );
            return sum + convertedAmount;
          }, 0);
        }

        monthlyTrends.push({
          month: date.toLocaleDateString(t("common.locale"), {
            year: "numeric",
            month: "short",
          }),
          income,
          expense,
          net: income - expense,
        });
      }

      setStatisticsData((prev) => ({
        ...prev,
        monthlyTrends,
      }));
    } catch (error) {
      console.error("Failed to load monthly trends:", error);
    }
  };

  const loadRecentTransactions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/transactions/search?page=1&page_size=10&sort_by=date&sort_order=desc`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setStatisticsData((prev) => ({
          ...prev,
          recentTransactions: data.data || [],
        }));
      }
    } catch (error) {
      console.error("Failed to load recent transactions:", error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStatisticsData();
    setRefreshing(false);
    showSuccess(t("messages.success.dataRefreshed"));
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

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">统计分析</h1>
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t("statistics.title")}
          </h1>
          <p className="text-gray-600">{t("statistics.subtitle")}</p>
          <p className="text-sm text-blue-600 mt-1">
            💱 {t("statistics.multiCurrencyNote")}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            options={[
              { value: "7d", label: t("statistics.periods.last7Days") },
              { value: "30d", label: t("statistics.periods.last30Days") },
              { value: "90d", label: t("statistics.periods.last90Days") },
              { value: "1y", label: t("statistics.periods.lastYear") },
            ]}
          />
          <Button
            onClick={handleRefresh}
            variant="outline"
            loading={refreshing}
            disabled={refreshing}
          >
            🔄 {t("common.refresh")}
          </Button>
        </div>
      </div>

      {/* Statistics overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                {t("statistics.overview.totalIncome")}
              </h3>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(statisticsData.totalIncome)}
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
                {t("statistics.overview.totalExpense")}
              </h3>
              <p className="text-2xl font-bold text-red-600">
                {formatCurrency(statisticsData.totalExpense)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div
              className={`p-3 rounded-full ${
                statisticsData.netIncome >= 0
                  ? "bg-blue-100 text-blue-600"
                  : "bg-orange-100 text-orange-600"
              }`}
            >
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
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">
                {t("statistics.overview.netIncome")}
              </h3>
              <p
                className={`text-2xl font-bold ${
                  statisticsData.netIncome >= 0
                    ? "text-blue-600"
                    : "text-orange-600"
                }`}
              >
                {formatCurrency(statisticsData.netIncome)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600">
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
                  d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">
                {t("statistics.overview.transactionCount")}
              </h3>
              <p className="text-2xl font-bold text-purple-600">
                {statisticsData.transactionCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 月度趋势图表 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">{t("statistics.charts.monthlyTrend")}</h3>
            <div className="flex space-x-2">
              <Button
                onClick={() =>
                  setChartType(chartType === "line" ? "bar" : "line")
                }
                variant="outline"
                size="sm"
              >
                {chartType === "line" ? `📊 ${t("statistics.charts.barChart")}` : `📈 ${t("statistics.charts.lineChart")}`}
              </Button>
            </div>
          </div>
          <TrendChart
            data={statisticsData.monthlyTrends}
            type={chartType}
            height={350}
            showIncome={true}
            showExpense={true}
            showNet={true}
          />
        </div>

        {/* 分类统计图表 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">{t("statistics.charts.categoryStats")}</h3>
            <div className="flex space-x-2">
              <Button
                onClick={() =>
                  setCategoryChartType(
                    categoryChartType === "doughnut" ? "bar" : "doughnut"
                  )
                }
                variant="outline"
                size="sm"
              >
                {categoryChartType === "doughnut"
                  ? `📊 ${t("statistics.charts.barChart")}`
                  : `🍩 ${t("statistics.charts.doughnutChart")}`}
              </Button>
            </div>
          </div>
          <CategoryChart
            data={statisticsData.categoryStats}
            type={categoryChartType}
            height={350}
            maxCategories={10}
          />
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {t("statistics.recentTransactions")}
        </h3>
        {statisticsData.recentTransactions.length > 0 ? (
          <div className="space-y-3">
            {statisticsData.recentTransactions.map((transaction) => (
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
                      {new Date(transaction.date).toLocaleDateString(t("common.locale"))}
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
        ) : (
          <p className="text-gray-500 text-center py-8">{t("transactions.noTransactions")}</p>
        )}
      </div>
    </div>
  );
};

export default Statistics;
