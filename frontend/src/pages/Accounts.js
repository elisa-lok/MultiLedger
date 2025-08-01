import React, { useState, useEffect } from "react";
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
      throw new Error(data.error || "获取账户失败");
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
      throw new Error(data.error || "创建账户失败");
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
      throw new Error(data.error || "更新账户失败");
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
      throw new Error(data.error || "删除账户失败");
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
      throw new Error(data.error || "获取账户摘要失败");
    }
    return data;
  },
};

// 账户类型配置
const ACCOUNT_TYPES = {
  cash: { name: "现金", icon: "💵", color: "blue" },
  checking: { name: "支票账户", icon: "🏦", color: "green" },
  savings: { name: "储蓄账户", icon: "💰", color: "yellow" },
  credit: { name: "信用卡", icon: "💳", color: "purple" },
  investment: { name: "投资账户", icon: "📈", color: "orange" },
};

// 货币选项
const CURRENCIES = [
  { value: "CNY", label: "人民币 (¥)" },
  { value: "USD", label: "美元 ($)" },
  { value: "EUR", label: "欧元 (€)" },
  { value: "JPY", label: "日元 (¥)" },
  { value: "GBP", label: "英镑 (£)" },
  { value: "HKD", label: "港币 (HK$)" },
  { value: "NZD", label: "纽元 (NZ$)" },
];

const Accounts = () => {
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
      showError("加载账户失败: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const response = await accountService.getAccountSummary();
      setSummary(response.data);
    } catch (error) {
      console.error("加载账户摘要失败:", error);
    }
  };

  const handleEdit = (account) => {
    setEditingAccount(account);
    setShowForm(true);
  };

  const handleDelete = async (account) => {
    if (
      !window.confirm(
        `确定要删除账户"${account.name}"吗？\n\n注意：删除账户将同时删除该账户下的所有交易记录！`
      )
    ) {
      return;
    }

    try {
      await accountService.deleteAccount(account.id);
      showSuccess("账户删除成功");
      loadAccounts();
      loadSummary();
    } catch (error) {
      showError("删除失败: " + error.message);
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
        <h1 className="text-2xl font-bold text-gray-900">账户管理</h1>
        <Button onClick={() => setShowForm(true)}>➕ 添加账户</Button>
      </div>

      {/* 账户摘要 */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-semibold text-blue-900">账户总数</h3>
            <p className="text-2xl font-bold text-blue-600">
              {accounts.length}
            </p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <h3 className="font-semibold text-green-900">总资产</h3>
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
            <h3 className="font-semibold text-red-900">总负债</h3>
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
            <h3 className="font-semibold text-purple-900">净资产</h3>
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
          const accountType = ACCOUNT_TYPES[account.type] || ACCOUNT_TYPES.cash;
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
                    <p className="text-sm text-gray-500">{accountType.name}</p>
                    <div className="flex items-center mt-1">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          account.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {account.is_active ? "活跃" : "非活跃"}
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
                    编辑
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => onDelete(account)}
                  >
                    删除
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
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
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
      newErrors.name = "请输入账户名称";
    } else if (formData.name.length > 255) {
      newErrors.name = "账户名称不能超过255个字符";
    }

    if (!formData.type) {
      newErrors.type = "请选择账户类型";
    }

    if (!formData.currency) {
      newErrors.currency = "请选择货币类型";
    }

    if (!formData.balance.trim()) {
      newErrors.balance = "请输入初始余额";
    } else if (isNaN(parseFloat(formData.balance))) {
      newErrors.balance = "请输入有效的数字";
    } else if (formData.type !== "credit" && parseFloat(formData.balance) < 0) {
      newErrors.balance = "非信用账户余额不能为负数";
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = "描述不能超过500个字符";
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
        showSuccess("账户更新成功");
      } else {
        await accountService.createAccount(submitData);
        showSuccess("账户创建成功");
      }

      onSuccess();
    } catch (error) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const accountTypeOptions = Object.entries(ACCOUNT_TYPES).map(
    ([key, value]) => ({
      value: key,
      label: `${value.icon} ${value.name}`,
    })
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={account ? "编辑账户" : "添加账户"}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="账户名称"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="请输入账户名称"
            required
            error={errors.name}
            maxLength={255}
          />

          <Select
            label="账户类型"
            name="type"
            value={formData.type}
            onChange={handleChange}
            options={accountTypeOptions}
            required
            error={errors.type}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="货币"
            name="currency"
            value={formData.currency}
            onChange={handleChange}
            options={CURRENCIES}
            required
            error={errors.currency}
          />

          <Input
            label={
              formData.type === "credit" ? "初始余额（可为负数）" : "初始余额"
            }
            type="number"
            step="0.01"
            name="balance"
            value={formData.balance}
            onChange={handleChange}
            placeholder={
              formData.type === "credit"
                ? "输入负数表示有余额"
                : "请输入初始余额"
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
                  信用账户说明
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>• 正数表示欠款金额（需要还款）</p>
                  <p>• 负数表示预付金额（有余额）</p>
                  <p>• 可以输入负数作为初始余额</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <Input
          label="描述"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="请输入账户描述（可选）"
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
            取消
          </Button>
          <Button type="submit" loading={loading} disabled={loading}>
            {account ? "更新" : "创建"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Accounts;
