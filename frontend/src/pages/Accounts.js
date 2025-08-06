import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Modal, Select } from "../components/common";
import { useToast } from "../components/Toast";

// API 基础 URL
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

// 获取 token
const getToken = () => {
  return localStorage.getItem("token");
};

// 账户 API 服务
const accountService = {
  // 获取所有账户
  async getAccounts() {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/accounts`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch accounts");
    }
    return data;
  },

  // 创建账户
  async createAccount(accountData) {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/accounts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(accountData),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to create account");
    }
    return data;
  },

  // 更新账户
  async updateAccount(id, accountData) {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/accounts/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(accountData),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to update account");
    }
    return data;
  },

  // 删除账户
  async deleteAccount(id) {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/accounts/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to delete account");
    }
  },

  // 获取账户摘要
  async getAccountSummary() {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/accounts/summary`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch account summary");
    }
    return data;
  },
};

// 账户类型配置 - 将在组件内部使用国际化
const ACCOUNT_TYPE_CONFIG = {
  cash: { icon: "💵", color: "blue" },
  checking: { icon: "🏦", color: "green" },
  savings: { icon: "💰", color: "yellow" },
  credit: { icon: "💳", color: "purple" },
  investment: { icon: "📈", color: "orange" },
};

// 货币选项 - 将在组件内部使用国际化
const CURRENCY_CODES = ["CNY", "USD", "EUR", "JPY", "GBP", "HKD", "NZD"];

// 获取账户类型名称的工具函数
const getAccountTypeName = (type, t) => {
  return t(`accounts.types.${type}`, type);
};

// 获取货币符号的工具函数
const getCurrencySymbol = (currency) => {
  const symbols = {
    CNY: "¥",
    USD: "$",
    EUR: "€",
    JPY: "¥",
    GBP: "£",
    HKD: "HK$",
    NZD: "NZ$",
  };
  return symbols[currency] || currency;
};

const Accounts = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();

  const [accounts, setAccounts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  useEffect(() => {
    loadAccounts();
    loadSummary();

    // 监听空状态下的添加账户事件
    const handleOpenAccountForm = () => {
      setShowForm(true);
    };

    window.addEventListener("openAccountForm", handleOpenAccountForm);
    return () => {
      window.removeEventListener("openAccountForm", handleOpenAccountForm);
    };
  }, []);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const response = await accountService.getAccounts();
      setAccounts(response.data || []);
    } catch (error) {
      showError(t("messages.error.loadFailed") + ": " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const response = await accountService.getAccountSummary();
      setSummary(response.data);
    } catch (error) {
      console.error("Failed to load account summary:", error);
    }
  };

  const handleEdit = (account) => {
    setEditingAccount(account);
    setShowForm(true);
  };

  const handleDelete = async (account) => {
    if (
      !window.confirm(
        t(
          "messages.confirm.deleteAccount",
          `确定要删除账户"${account.name}"吗？\n\n注意：删除账户将同时删除该账户下的所有交易记录！`
        )
      )
    ) {
      return;
    }

    try {
      await accountService.deleteAccount(account.id);
      showSuccess(t("messages.success.accountDeleted"));
      loadAccounts();
      loadSummary();
    } catch (error) {
      showError(
        t("messages.error.deleteFailed", "删除失败") + ": " + error.message
      );
    }
  };

  const handleFormSuccess = () => {
    loadAccounts();
    loadSummary();
    setShowForm(false);
    setEditingAccount(null);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingAccount(null);
  };

  const formatCurrency = (amount, currency) => {
    const currencySymbols = {
      CNY: "¥",
      USD: "$",
      EUR: "€",
      JPY: "¥",
      GBP: "£",
      HKD: "HK$",
      NZD: "NZ$",
    };
    const symbol = currencySymbols[currency] || currency;
    return `${symbol}${Number(amount).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {t("accounts.title")}
        </h1>
        <Button onClick={() => setShowForm(true)}>
          ➕ {t("accounts.addAccount")}
        </Button>
      </div>

      {/* 账户摘要 */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-semibold text-blue-900">
              {t("accounts.summary.totalAccounts")}
            </h3>
            <p className="text-2xl font-bold text-blue-600">
              {accounts.length}
            </p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <h3 className="font-semibold text-green-900">
              {t("accounts.summary.totalAssets")}
            </h3>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(
                accounts
                  .filter((acc) => acc.balance >= 0)
                  .reduce((sum, acc) => sum + acc.balance, 0),
                "CNY"
              )}
            </p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <h3 className="font-semibold text-red-900">
              {t("accounts.summary.totalLiabilities")}
            </h3>
            <p className="text-2xl font-bold text-red-600">
              {formatCurrency(
                Math.abs(
                  accounts
                    .filter((acc) => acc.balance < 0)
                    .reduce((sum, acc) => sum + acc.balance, 0)
                ),
                "CNY"
              )}
            </p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <h3 className="font-semibold text-purple-900">
              {t("accounts.summary.netWorth")}
            </h3>
            <p className="text-2xl font-bold text-purple-600">
              {formatCurrency(
                accounts.reduce((sum, acc) => sum + acc.balance, 0),
                "CNY"
              )}
            </p>
          </div>
        </div>
      )}

      {/* 账户列表 */}
      <AccountList
        accounts={accounts}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDelete}
        formatCurrency={formatCurrency}
      />

      {/* 账户表单 */}
      <AccountForm
        isOpen={showForm}
        onClose={handleFormClose}
        account={editingAccount}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
};

// 账户列表组件
const AccountList = ({
  accounts,
  loading,
  onEdit,
  onDelete,
  formatCurrency,
}) => {
  const { t } = useTranslation();
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-6xl mb-4">💳</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">暂无账户</h3>
        <p className="text-gray-500 mb-4">添加您的第一个账户来开始管理财务</p>
        <Button
          onClick={() =>
            window.dispatchEvent(new CustomEvent("openAccountForm"))
          }
          variant="primary"
        >
          ➕ 添加账户
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
        {accounts.map((account) => {
          const accountType =
            ACCOUNT_TYPE_CONFIG[account.type] || ACCOUNT_TYPE_CONFIG.cash;
          return (
            <div
              key={account.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-12 h-12 bg-${accountType.color}-100 rounded-full flex items-center justify-center text-2xl`}
                  >
                    {accountType.icon}
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {account.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {getAccountTypeName(account.type, t)}
                    </p>
                    <div className="flex items-center mt-1">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          account.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {account.is_active
                          ? t("accounts.isActive", "活跃")
                          : t("accounts.inactive", "非活跃")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onEdit(account)}
                  >
                    {t("common.edit")}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => onDelete(account)}
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              </div>
              <div className="text-right">
                <p
                  className={`text-2xl font-bold ${
                    account.balance >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {formatCurrency(account.balance, account.currency)}
                </p>
              </div>
              {account.description && (
                <p className="text-sm text-gray-600 mt-2">
                  {account.description}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 账户表单组件
const AccountForm = ({ isOpen, onClose, account, onSuccess }) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);

  // 获取货币选项
  const getCurrencyOptions = () => {
    return CURRENCY_CODES.map((code) => ({
      value: code,
      label: `${t(`currencies.${code}`, code)} (${getCurrencySymbol(code)})`,
    }));
  };

  // 获取账户类型选项
  const getAccountTypeOptions = () => {
    return Object.entries(ACCOUNT_TYPE_CONFIG).map(([key, value]) => ({
      value: key,
      label: `${value.icon} ${getAccountTypeName(key, t)}`,
    }));
  };

  const [formData, setFormData] = useState({
    name: "",
    type: "cash",
    currency: "CNY",
    balance: "",
    description: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (account) {
      setFormData({
        name: account.name || "",
        type: account.type || "cash",
        currency: account.currency || "CNY",
        balance: account.balance?.toString() || "",
        description: account.description || "",
      });
    } else {
      setFormData({
        name: "",
        type: "cash",
        currency: "CNY",
        balance: "",
        description: "",
      });
    }
    setErrors({});
  }, [account, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = t("messages.validation.required", "此字段为必填项");
    } else if (formData.name.length > 255) {
      newErrors.name = t(
        "accounts.validation.nameTooLong",
        "账户名称不能超过255个字符"
      );
    }

    if (!formData.type) {
      newErrors.type = t("accounts.validation.typeRequired", "请选择账户类型");
    }

    if (!formData.currency) {
      newErrors.currency = t(
        "accounts.validation.currencyRequired",
        "请选择货币类型"
      );
    }

    if (!formData.balance.trim()) {
      newErrors.balance = t(
        "accounts.validation.balanceRequired",
        "请输入初始余额"
      );
    } else if (isNaN(parseFloat(formData.balance))) {
      newErrors.balance = t(
        "messages.validation.invalidAmount",
        "请输入有效的数字"
      );
    } else if (formData.type !== "credit" && parseFloat(formData.balance) < 0) {
      newErrors.balance = t(
        "accounts.validation.balanceNegative",
        "非信用账户余额不能为负数"
      );
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = t(
        "accounts.validation.descriptionTooLong",
        "描述不能超过500个字符"
      );
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const submitData = {
        ...formData,
        balance: parseFloat(formData.balance),
      };

      if (account) {
        await accountService.updateAccount(account.id, submitData);
        showSuccess(t("messages.success.accountUpdated"));
      } else {
        await accountService.createAccount(submitData);
        showSuccess(t("messages.success.accountCreated"));
      }

      onSuccess();
    } catch (error) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        account
          ? t("accounts.editAccount", "编辑账户")
          : t("accounts.addAccount")
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t("accounts.accountName")}
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder={t("accounts.accountNamePlaceholder", "请输入账户名称")}
            required
            error={errors.name}
            maxLength={255}
          />

          <Select
            label={t("accounts.accountType")}
            name="type"
            value={formData.type}
            onChange={handleChange}
            options={getAccountTypeOptions()}
            required
            error={errors.type}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label={t("accounts.currency")}
            name="currency"
            value={formData.currency}
            onChange={handleChange}
            options={getCurrencyOptions()}
            required
            error={errors.currency}
          />

          <Input
            label={
              formData.type === "credit"
                ? t("accounts.initialBalanceCredit", "初始余额（可为负数）")
                : t("accounts.initialBalance")
            }
            type="number"
            step="0.01"
            name="balance"
            value={formData.balance}
            onChange={handleChange}
            placeholder={
              formData.type === "credit"
                ? t("accounts.balancePlaceholderCredit", "输入负数表示有余额")
                : t("accounts.balancePlaceholder", "请输入初始余额")
            }
            required
            error={errors.balance}
          />
        </div>

        {/* 信用账户特殊说明 */}
        {formData.type === "credit" && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-yellow-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  {t("accounts.creditAccountNote", "信用账户说明")}
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    •{" "}
                    {t(
                      "accounts.creditPositive",
                      "正数表示欠款金额（需要还款）"
                    )}
                  </p>
                  <p>
                    •{" "}
                    {t("accounts.creditNegative", "负数表示预付金额（有余额）")}
                  </p>
                  <p>
                    •{" "}
                    {t(
                      "accounts.creditCanNegative",
                      "可以输入负数作为初始余额"
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <Input
          label={t("accounts.description")}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder={t(
            "accounts.descriptionPlaceholder",
            "请输入账户描述（可选）"
          )}
          multiline
          rows={3}
          error={errors.description}
        />

        <div className="flex justify-end space-x-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            {t("common.cancel")}
          </Button>
          <Button type="submit" loading={loading} disabled={loading}>
            {account ? t("common.update") : t("common.create")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Accounts;
