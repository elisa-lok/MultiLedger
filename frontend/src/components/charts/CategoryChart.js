import React from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../../hooks/useCategoryTranslation";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const CategoryChart = ({
  data = [],
  type = "doughnut",
  height = 400,
  maxCategories = 10,
}) => {
  const { t } = useTranslation();
  const { getCategoryDisplayName } = useCategoryTranslation();
  const formatCurrency = (value) => {
    return `¥${Number(value).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // 限制显示的分类数量
  const limitedData = data.slice(0, maxCategories);

  // 生成颜色
  const generateColors = (count) => {
    const colors = [
      "#ef4444",
      "#f97316",
      "#f59e0b",
      "#eab308",
      "#84cc16",
      "#22c55e",
      "#10b981",
      "#14b8a6",
      "#06b6d4",
      "#0ea5e9",
      "#3b82f6",
      "#6366f1",
      "#8b5cf6",
      "#a855f7",
      "#d946ef",
      "#ec4899",
      "#f43f5e",
      "#6b7280",
      "#374151",
      "#1f2937",
    ];
    return colors.slice(0, count);
  };

  const chartData = {
    labels: limitedData.map((item) => getCategoryDisplayName(item.name)),
    datasets: [
      {
        data: limitedData.map((item) => item.amount),
        backgroundColor: generateColors(limitedData.length),
        borderColor: generateColors(limitedData.length).map((color) => color),
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: type === "doughnut" ? "right" : "top",
        labels: {
          generateLabels: function (chart) {
            const data = chart.data;
            if (data.labels.length && data.datasets.length) {
              return data.labels.map((label, i) => {
                const value = data.datasets[0].data[i];
                const category = limitedData[i];
                return {
                  text: `${label} (${category.count}${t("common.transactions", "笔")})`,
                  fillStyle: data.datasets[0].backgroundColor[i],
                  strokeStyle: data.datasets[0].borderColor[i],
                  lineWidth: data.datasets[0].borderWidth,
                  hidden: false,
                  index: i,
                };
              });
            }
            return [];
          },
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const category = limitedData[context.dataIndex];
            const percentage = (
              (context.parsed /
                limitedData.reduce((sum, item) => sum + item.amount, 0)) *
              100
            ).toFixed(1);
            return [
              `${context.label}: ${formatCurrency(context.parsed)}`,
              `${t("statistics.percentage", "占比")}: ${percentage}%`,
              `${t("statistics.transactionCount", "交易笔数")}: ${category.count}${t("common.transactions", "笔")}`,
            ];
          },
        },
      },
    },
    scales:
      type === "bar"
        ? {
            y: {
              beginAtZero: true,
              ticks: {
                callback: function (value) {
                  return formatCurrency(value);
                },
              },
            },
          }
        : undefined,
  };

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="text-center">
          <svg
            className="w-12 h-12 mx-auto mb-4 text-gray-400"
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
          <p>{t("statistics.noCategoryData", "暂无分类数据")}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: `${height}px` }}>
      {type === "doughnut" ? (
        <Doughnut data={chartData} options={options} />
      ) : (
        <Bar data={chartData} options={options} />
      )}
    </div>
  );
};

export default CategoryChart;
