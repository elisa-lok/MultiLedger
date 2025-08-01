import React, { useState, useEffect } from "react";
import { Button, Input, Select } from "../common";
import { CurrencySelector } from "../currency";
import { isValidCurrency } from "../../utils/currency";

const AccountForm = ({
  account = null,
  onSubmit,
  onCancel,
  isEditing = false,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    currency: "CNY",
    balance: "0",
    description: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // 账户类型选项
  const accountTypeOptions = [
    { value: "checking", label: "支票账户" },
    { value: "savings", label: "储蓄账户" },
    { value: "credit", label: "信用账户" },
    { value: "cash", label: "现金账户" },
    { value: "investment", label: "投资账户" },
  ];

  useEffect(() => {
    if (account) {
      setFormData({
        name: account.name || "",
        type: account.type || "",
        currency: account.currency || "CNY",
        balance: account.balance?.toString() || "0",
        description: account.description || "",
      });
    }
  }, [account]);

  const validateForm = () => {
    const newErrors = {};

    // 验证账户名称
    if (!formData.name.trim()) {
      newErrors.name = "账户名称不能为空";
    } else if (formData.name.length > 255) {
      newErrors.name = "账户名称不能超过255个字符";
    }

    // 验证账户类型
    if (!formData.type) {
      newErrors.type = "请选择账户类型";
    }

    // 验证货币
    if (!formData.currency) {
      newErrors.currency = "请选择货币";
    } else if (!isValidCurrency(formData.currency)) {
      newErrors.currency = "不支持的货币类型";
    }

    // 验证余额
    const balance = parseFloat(formData.balance);
    if (isNaN(balance)) {
      newErrors.balance = "请输入有效的余额";
    } else if (formData.type !== "credit" && balance < 0) {
      newErrors.balance = "非信用账户余额不能为负数";
    }

    // 验证描述长度
    if (formData.description && formData.description.length > 500) {
      newErrors.description = "描述不能超过500个字符";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // 清除对应字段的错误
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const submitData = {
        name: formData.name.trim(),
        type: formData.type,
        currency: formData.currency,
        balance: parseFloat(formData.balance),
        description: formData.description.trim(),
      };

      await onSubmit(submitData);
    } catch (error) {
      setErrors({
        submit: error.message || "操作失败，请重试",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBalanceChange = (e) => {
    const value = e.target.value;
    // 只允许数字、小数点和负号
    if (value === "" || /^-?\\d*\\.?\\d*$/.test(value)) {
      handleInputChange("balance", value);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 全局错误信息 */}
      {errors.submit && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">{errors.submit}</p>
        </div>
      )}

      {/* 账户名称 */}
      <Input
        label="账户名称"
        type="text"
        value={formData.name}
        onChange={(e) => handleInputChange("name", e.target.value)}
        placeholder="请输入账户名称"
        error={errors.name}
        required
        maxLength={255}
      />

      {/* 账户类型 */}
      <Select
        label="账户类型"
        value={formData.type}
        onChange={(e) => handleInputChange("type", e.target.value)}
        options={accountTypeOptions}
        placeholder="请选择账户类型"
        error={errors.type}
        required
        disabled={isEditing} // 编辑时不允许修改类型
      />

      {/* 货币类型 */}
      <CurrencySelector
        label="货币类型"
        value={formData.currency}
        onChange={(e) => handleInputChange("currency", e.target.value)}
        error={errors.currency}
        required
        disabled={isEditing} // 编辑时不允许修改货币
      />

      {/* 初始余额 */}
      <Input
        label={isEditing ? "当前余额" : "初始余额"}
        type="text"
        value={formData.balance}
        onChange={handleBalanceChange}
        placeholder="0.00"
        error={errors.balance}
        required
      />

      {/* 信用账户提示 */}
      {formData.type === "credit" && (
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-yellow-800 text-sm">
            <strong>信用账户说明：</strong> 正数表示欠款金额，负数表示预付金额。
          </p>
        </div>
      )}

      {/* 账户描述 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          账户描述
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => handleInputChange("description", e.target.value)}
          placeholder="请输入账户描述（可选）"
          rows={3}
          maxLength={500}
          className={`
            block w-full px-3 py-2 border rounded-lg shadow-sm placeholder-gray-400 
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
            ${
              errors.description
                ? "border-red-300 text-red-900 focus:ring-red-500 focus:border-red-500"
                : "border-gray-300"
            }
          `}
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600">{errors.description}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {formData.description.length}/500
        </p>
      </div>

      {/* 操作按钮 */}
      <div className="flex space-x-3 pt-4">
        <Button
          type="button"
          onClick={onCancel}
          variant="outline"
          className="flex-1"
          disabled={loading}
        >
          取消
        </Button>
        <Button
          type="submit"
          variant="primary"
          className="flex-1"
          loading={loading}
          disabled={loading}
        >
          {isEditing ? "更新账户" : "创建账户"}
        </Button>
      </div>
    </form>
  );
};

export default AccountForm;
