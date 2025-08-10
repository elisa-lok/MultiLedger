import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../../hooks/useCategoryTranslation";
import { Button } from "../common";
import { useToast } from "../Toast";
import {
  deleteTransaction,
  TRANSACTION_TYPE_NAMES,
} from "../../services/transactionService";



const TransactionList = ({
  transactions = [],
  loading = false,
  onEdit,
  onRefresh,
}) => {
  const { t } = useTranslation();
  const { getCategoryDisplayName } = useCategoryTranslation();

  const getCategoryLabel = (category) => {
    return getCategoryDisplayName(category);
  };

  const getMemberLabel = (memberName) => {
    return memberName; // 直接显示原始成员名称
  };

  const getAccountLabel = (accountName) => {
    return accountName; // 直接显示原始账户名称
  };

  const getTransactionTypeLabel = (type) => {
    return t(`transactions.types.${type}`, TRANSACTION_TYPE_NAMES[type]);
  };
  const { showSuccess, showError, showWarning } = useToast();
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (transaction) => {
    if (
      !window.confirm(
        t("messages.confirm.deleteTransaction", "确定要删除这笔交易记录吗？")
      )
    ) {
      return;
    }

    setDeletingId(transaction.id);
    try {
      await deleteTransaction(transaction.id);
      showSuccess(t("messages.success.transactionDeleted"));
      onRefresh?.();
    } catch (error) {
      showError(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatAmount = (amount, type, currency) => {
    const sign = type === "expense" ? "-" : "+";
    const colorClass =
      type === "expense"
        ? "text-red-600"
        : type === "income"
        ? "text-green-600"
        : "text-blue-600";

    return (
      <span className={`font-semibold ${colorClass}`}>
        {sign}
        {currency} {amount.toFixed(2)}
      </span>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString(
      t("common.locale", "zh-CN"),
      {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }
    );
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "income":
        return "bg-green-100 text-green-800";
      case "expense":
        return "bg-red-100 text-red-800";
      case "transfer":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow">
        <div className="p-12 text-center">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("transactions.noTransactions", "暂无交易记录")}
          </h3>
          <p className="text-gray-500">
            {t(
              "transactions.addFirstTransaction",
              "添加您的第一笔交易开始使用"
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.date", "日期")}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.type", "类型")}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.category", "分类")}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.amount", "金额")}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.account", "账户")}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.member", "成员")}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("transactions.description", "备注")}
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t("common.actions", "操作")}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {transactions.map((transaction) => (
              <tr key={transaction.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {formatDate(transaction.date)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTypeColor(
                      transaction.type
                    )}`}
                  >
                    {getTransactionTypeLabel(transaction.type)}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {getCategoryLabel(transaction.category)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {formatAmount(
                    transaction.amount,
                    transaction.type,
                    transaction.currency
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <div>
                    <div>{getAccountLabel(transaction.account?.name)}</div>
                    {transaction.to_account && (
                      <div className="text-xs text-gray-500">
                        → {getAccountLabel(transaction.to_account.name)}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {transaction.member?.name
                    ? getMemberLabel(transaction.member.name)
                    : "-"}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  <div
                    className="max-w-xs truncate"
                    title={transaction.description}
                  >
                    {transaction.description || "-"}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit?.(transaction)}
                    >
                      {t("common.edit", "编辑")}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={deletingId === transaction.id}
                      onClick={() => handleDelete(transaction)}
                    >
                      {t("common.delete", "删除")}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionList;
