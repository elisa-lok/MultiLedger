import React, { useState, useEffect } from "react";
import { Button, Input, Select } from "../common";
import { ExchangeRateDisplay } from "../currency";
import { formatCurrency, getCurrencyInfo } from "../../utils/currency";

const TransferForm = ({
  accounts = [],
  onSubmit,
  onCancel,
  initialFromAccount = null,
  initialToAccount = null,
}) => {
  const [formData, setFormData] = useState({
    fromAccountId: initialFromAccount?.id || "",
    toAccountId: initialToAccount?.id || "",
    amount: "",
    description: "",
    exchangeRate: null,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fromAccount, setFromAccount] = useState(null);
  const [toAccount, setToAccount] = useState(null);
  const [needsExchangeRate, setNeedsExchangeRate] = useState(false);

  useEffect(() => {
    const from = accounts.find((acc) => acc.id === formData.fromAccountId);
    const to = accounts.find((acc) => acc.id === formData.toAccountId);

    setFromAccount(from);
    setToAccount(to);

    // 检查是否需要汇率转换
    const needsRate = from && to && from.currency !== to.currency;
    setNeedsExchangeRate(needsRate);

    if (!needsRate) {
      setFormData((prev) => ({ ...prev, exchangeRate: null }));
    }
  }, [formData.fromAccountId, formData.toAccountId, accounts]);

  const validateForm = () => {
    const newErrors = {};

    // 验证转出账户
    if (!formData.fromAccountId) {
      newErrors.fromAccountId = "请选择转出账户";
    }

    // 验证转入账户
    if (!formData.toAccountId) {
      newErrors.toAccountId = "请选择转入账户";
    }

    // 验证不能是同一个账户
    if (
      formData.fromAccountId &&
      formData.toAccountId &&
      formData.fromAccountId === formData.toAccountId
    ) {
      newErrors.toAccountId = "转入账户不能与转出账户相同";
    }

    // 验证金额
    const amount = parseFloat(formData.amount);
    if (!formData.amount || isNaN(amount) || amount <= 0) {
      newErrors.amount = "请输入有效的转账金额";
    } else if (
      fromAccount &&
      amount > fromAccount.balance &&
      fromAccount.type !== "credit"
    ) {
      newErrors.amount = "转账金额不能超过账户余额";
    }

    // 验证汇率（如果需要）
    if (
      needsExchangeRate &&
      (!formData.exchangeRate || formData.exchangeRate <= 0)
    ) {
      newErrors.exchangeRate = "请输入有效的汇率";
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

  const handleAmountChange = (e) => {
    const value = e.target.value;
    // 只允许数字和小数点
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      handleInputChange("amount", value);
    }
  };

  const handleExchangeRateChange = (e) => {
    const value = e.target.value;
    // 只允许数字和小数点
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      handleInputChange("exchangeRate", value);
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
        from_account_id: formData.fromAccountId,
        to_account_id: formData.toAccountId,
        amount: parseFloat(formData.amount),
        description: formData.description.trim(),
        exchange_rate: needsExchangeRate
          ? parseFloat(formData.exchangeRate)
          : null,
      };

      await onSubmit(submitData);
    } catch (error) {
      setErrors({
        submit: error.message || "转账失败，请重试",
      });
    } finally {
      setLoading(false);
    }
  };

  const getAccountOptions = (excludeId = null) => {
    return accounts
      .filter((account) => account.is_active && account.id !== excludeId)
      .map((account) => ({
        value: account.id,
        label: `${account.name} (${formatCurrency(
          account.balance,
          account.currency
        )})`,
      }));
  };

  const calculateConvertedAmount = () => {
    if (!needsExchangeRate || !formData.amount || !formData.exchangeRate) {
      return null;
    }

    const amount = parseFloat(formData.amount);
    const rate = parseFloat(formData.exchangeRate);

    if (isNaN(amount) || isNaN(rate)) {
      return null;
    }

    return amount * rate;
  };

  const convertedAmount = calculateConvertedAmount();

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 全局错误信息 */}
      {errors.submit && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">{errors.submit}</p>
        </div>
      )}

      {/* 转出账户 */}
      <Select
        label="转出账户"
        value={formData.fromAccountId}
        onChange={(e) => handleInputChange("fromAccountId", e.target.value)}
        options={getAccountOptions(formData.toAccountId)}
        placeholder="请选择转出账户"
        error={errors.fromAccountId}
        required
      />

      {/* 转入账户 */}
      <Select
        label="转入账户"
        value={formData.toAccountId}
        onChange={(e) => handleInputChange("toAccountId", e.target.value)}
        options={getAccountOptions(formData.fromAccountId)}
        placeholder="请选择转入账户"
        error={errors.toAccountId}
        required
      />

      {/* 转账金额 */}
      <Input
        label={`转账金额${fromAccount ? ` (${fromAccount.currency})` : ""}`}
        type="text"
        value={formData.amount}
        onChange={handleAmountChange}
        placeholder="0.00"
        error={errors.amount}
        required
      />

      {/* 账户余额提示 */}
      {fromAccount && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-blue-800 text-sm">
            <strong>{fromAccount.name}</strong> 当前余额:{" "}
            {formatCurrency(fromAccount.balance, fromAccount.currency)}
          </p>
          {fromAccount.type === "credit" && (
            <p className="text-blue-600 text-xs mt-1">
              信用账户可以超出当前余额进行转账
            </p>
          )}
        </div>
      )}

      {/* 汇率转换 */}
      {needsExchangeRate && (
        <div className="space-y-4">
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h4 className="text-sm font-medium text-yellow-800 mb-2">
              货币转换
            </h4>
            <p className="text-yellow-700 text-sm">
              从 {getCurrencyInfo(fromAccount.currency).name} 转换到{" "}
              {getCurrencyInfo(toAccount.currency).name}
            </p>
          </div>

          {/* 汇率显示 */}
          <ExchangeRateDisplay
            fromCurrency={fromAccount.currency}
            toCurrency={toAccount.currency}
            amount={parseFloat(formData.amount) || 1}
          />

          {/* 手动汇率输入 */}
          <Input
            label={`汇率 (1 ${fromAccount.currency} = ? ${toAccount.currency})`}
            type="text"
            value={formData.exchangeRate}
            onChange={handleExchangeRateChange}
            placeholder="请输入汇率"
            error={errors.exchangeRate}
            required
          />

          {/* 转换后金额预览 */}
          {convertedAmount && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 text-sm">
                <strong>转入金额预览:</strong>{" "}
                {formatCurrency(convertedAmount, toAccount.currency)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 转账描述 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          转账描述
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => handleInputChange("description", e.target.value)}
          placeholder="请输入转账描述（可选）"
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

      {/* 转账摘要 */}
      {fromAccount && toAccount && formData.amount && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 mb-2">转账摘要</h4>
          <div className="space-y-1 text-sm text-gray-600">
            <div className="flex justify-between">
              <span>从:</span>
              <span>{fromAccount.name}</span>
            </div>
            <div className="flex justify-between">
              <span>到:</span>
              <span>{toAccount.name}</span>
            </div>
            <div className="flex justify-between">
              <span>转出金额:</span>
              <span>
                {formatCurrency(
                  parseFloat(formData.amount),
                  fromAccount.currency
                )}
              </span>
            </div>
            {needsExchangeRate && convertedAmount && (
              <div className="flex justify-between">
                <span>转入金额:</span>
                <span>
                  {formatCurrency(convertedAmount, toAccount.currency)}
                </span>
              </div>
            )}
            {needsExchangeRate && formData.exchangeRate && (
              <div className="flex justify-between">
                <span>汇率:</span>
                <span>
                  1 {fromAccount.currency} = {formData.exchangeRate}{" "}
                  {toAccount.currency}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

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
          确认转账
        </Button>
      </div>
    </form>
  );
};

export default TransferForm;
