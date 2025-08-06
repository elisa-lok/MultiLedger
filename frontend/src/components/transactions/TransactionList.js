import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../common";
import { useToast } from "../Toast";
import {
  deleteTransaction,
  TRANSACTION_TYPE_NAMES,
} from "../../services/transactionService";

// Utility function to translate transaction content
const useTransactionContentTranslation = () => {
  const { t } = useTranslation();

  // Mapping from Chinese content to English keys
  const chineseToEnglishKeyMap = {
    // Transaction types (already handled by TRANSACTION_TYPE_NAMES)
    收入: "income",
    支出: "expense",
    转账: "transfer",

    // Categories (reuse from categories mapping)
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

    // Member names (reuse from members mapping)
    管理员: "administrator",
    用户: "user",
    访客: "guest",
    成员: "member",
    家长: "parent",
    孩子: "child",
    配偶: "spouse",
    父亲: "father",
    母亲: "mother",
    儿子: "son",
    女儿: "daughter",
    爷爷: "grandfather",
    奶奶: "grandmother",
    哥哥: "brother",
    姐姐: "sister",
    朋友: "friend",
    同事: "colleague",
    丈夫: "husband",
    妻子: "wife",

    // Account names
    现金: "cash",
    银行卡: "bankCard",
    信用卡: "creditCard",
    储蓄账户: "savings",
    支票账户: "checking",
    投资账户: "investment",

    // Common variations
    工资收入: "salary",
    薪水: "salary",
    交通费: "transport",
    出行: "transport",
    吃饭: "food",
    用餐: "food",
    购买: "shopping",
    消费: "shopping",
    爸爸: "father",
    妈妈: "mother",
    老公: "husband",
    老婆: "wife",
  };

  const translateContent = (content, contentType = "general") => {
    if (!content) return "";

    // First, try to find English key for Chinese content
    const englishKey = chineseToEnglishKeyMap[content];
    if (englishKey) {
      switch (contentType) {
        case "category":
          return t(`categories.names.${englishKey}`, content);
        case "member":
          return t(`members.names.${englishKey}`, content);
        case "account":
          return t(`accounts.names.${englishKey}`, content);
        default:
          return t(`transactions.content.${englishKey}`, content);
      }
    }

    // Try specific content type translation
    switch (contentType) {
      case "category":
        const categoryTranslation = t(`categories.names.${content}`, content);
        return categoryTranslation !== content ? categoryTranslation : content;
      case "member":
        const memberTranslation = t(`members.names.${content}`, content);
        return memberTranslation !== content ? memberTranslation : content;
      case "account":
        const accountTranslation = t(`accounts.names.${content}`, content);
        return accountTranslation !== content ? accountTranslation : content;
      default:
        return content;
    }
  };

  return { translateContent };
};

const TransactionList = ({
  transactions = [],
  loading = false,
  onEdit,
  onRefresh,
}) => {
  const { t } = useTranslation();
  const { translateContent } = useTransactionContentTranslation();

  const getCategoryLabel = (category) => {
    return translateContent(category, "category");
  };

  const getMemberLabel = (memberName) => {
    return translateContent(memberName, "member");
  };

  const getAccountLabel = (accountName) => {
    return translateContent(accountName, "account");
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
