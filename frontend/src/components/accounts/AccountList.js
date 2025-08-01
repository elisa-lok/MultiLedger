import React, { useState, useEffect } from "react";
import { Button, Loading, Modal } from "../common";
import { formatCurrency, getCurrencySymbol } from "../../utils/currency";
import AccountCard from "./AccountCard";
import AccountForm from "./AccountForm";

const AccountList = ({
  accounts: externalAccounts,
  onAccountSelect,
  selectedAccountId,
  showActions = true,
  filterType = "",
  filterCurrency = "",
  onAccountsChange,
  className = "",
}) => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (externalAccounts) {
      setAccounts(externalAccounts);
      setLoading(false);
    } else {
      fetchAccounts();
    }
    if (showActions) {
      fetchAccountSummary();
    }
  }, [externalAccounts, filterType, filterCurrency]);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      setError(null);

      let url = "/api/accounts";
      const params = new URLSearchParams();

      if (filterType) params.append("type", filterType);
      if (filterCurrency) params.append("currency", filterCurrency);

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("获取账户列表失败");
      }

      const data = await response.json();
      setAccounts(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccountSummary = async () => {
    try {
      const response = await fetch("/api/accounts/summary");
      if (response.ok) {
        const data = await response.json();
        setSummary(data.data);
      }
    } catch (err) {
      console.error("获取账户汇总失败:", err);
    }
  };

  const handleCreateAccount = async (accountData) => {
    try {
      const response = await fetch("/api/accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(accountData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "创建账户失败");
      }

      if (externalAccounts && onAccountsChange) {
        await onAccountsChange();
      } else {
        await fetchAccounts();
      }
      if (showActions) {
        await fetchAccountSummary();
      }
      setShowCreateModal(false);
    } catch (err) {
      throw err; // 让表单组件处理错误
    }
  };

  const handleEditAccount = async (accountData) => {
    try {
      const response = await fetch(`/api/accounts/${editingAccount.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(accountData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "更新账户失败");
      }

      if (externalAccounts && onAccountsChange) {
        await onAccountsChange();
      } else {
        await fetchAccounts();
      }
      if (showActions) {
        await fetchAccountSummary();
      }
      setEditingAccount(null);
    } catch (err) {
      throw err; // 让表单组件处理错误
    }
  };

  const handleDeleteAccount = async (accountId) => {
    if (!window.confirm("确定要删除这个账户吗？此操作不可撤销。")) {
      return;
    }

    try {
      const response = await fetch(`/api/accounts/${accountId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "删除账户失败");
      }

      if (externalAccounts && onAccountsChange) {
        await onAccountsChange();
      } else {
        await fetchAccounts();
      }
      if (showActions) {
        await fetchAccountSummary();
      }
    } catch (err) {
      alert(`删除失败: ${err.message}`);
    }
  };

  const getAccountTypeLabel = (type) => {
    const typeLabels = {
      checking: "支票账户",
      savings: "储蓄账户",
      credit: "信用账户",
      cash: "现金账户",
      investment: "投资账户",
    };
    return typeLabels[type] || type;
  };

  const getAccountTypeColor = (type) => {
    const typeColors = {
      checking: "bg-blue-100 text-blue-800",
      savings: "bg-green-100 text-green-800",
      credit: "bg-red-100 text-red-800",
      cash: "bg-yellow-100 text-yellow-800",
      investment: "bg-purple-100 text-purple-800",
    };
    return typeColors[type] || "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return <Loading text="加载账户列表中..." />;
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center">
          <svg
            className="w-5 h-5 text-red-400 mr-2"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <span className="text-red-700">{error}</span>
        </div>
        <Button
          onClick={fetchAccounts}
          variant="outline"
          size="sm"
          className="mt-2"
        >
          重试
        </Button>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 账户汇总 */}
      {showActions && summary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">
              {accounts.length}
            </div>
            <div className="text-sm text-gray-600">总账户数</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(summary.total_assets || 0, "CNY")}
            </div>
            <div className="text-sm text-gray-600">总资产</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(summary.total_liabilities || 0, "CNY")}
            </div>
            <div className="text-sm text-gray-600">总负债</div>
          </div>
        </div>
      )}

      {/* 操作栏 */}
      {showActions && (
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">账户列表</h2>
          <Button onClick={() => setShowCreateModal(true)} variant="primary">
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            新建账户
          </Button>
        </div>
      )}

      {/* 账户列表 */}
      {accounts.length === 0 ? (
        <div className="text-center py-8">
          <svg
            className="w-12 h-12 text-gray-400 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
          <p className="text-gray-500">暂无账户</p>
          {showActions && (
            <Button
              onClick={() => setShowCreateModal(true)}
              variant="outline"
              className="mt-4"
            >
              创建第一个账户
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              isSelected={selectedAccountId === account.id}
              onClick={() => onAccountSelect && onAccountSelect(account)}
              onEdit={() => setEditingAccount(account)}
              onDelete={() => handleDeleteAccount(account.id)}
              showActions={showActions}
              getTypeLabel={getAccountTypeLabel}
              getTypeColor={getAccountTypeColor}
            />
          ))}
        </div>
      )}

      {/* 创建账户模态框 */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="创建新账户"
        size="md"
      >
        <AccountForm
          onSubmit={handleCreateAccount}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>

      {/* 编辑账户模态框 */}
      <Modal
        isOpen={!!editingAccount}
        onClose={() => setEditingAccount(null)}
        title="编辑账户"
        size="md"
      >
        <AccountForm
          account={editingAccount}
          onSubmit={handleEditAccount}
          onCancel={() => setEditingAccount(null)}
          isEditing
        />
      </Modal>
    </div>
  );
};

export default AccountList;
