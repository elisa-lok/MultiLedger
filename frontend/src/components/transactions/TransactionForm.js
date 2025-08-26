import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Select, Modal } from "../common";
import { useToast } from "../Toast";
import {
  createTransaction,
  updateTransaction,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_NAMES,
} from "../../services/transactionService";
import { getCategories } from "../../services/categoryService";
import { getMembers } from "../../services/memberService";

const TransactionForm = ({
  isOpen,
  onClose,
  transaction = null,
  accounts = [],
  accountsLoading = false,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [members, setMembers] = useState([]);

  const [formData, setFormData] = useState({
    amount: "",
    currency: "CNY",
    type: TRANSACTION_TYPES.EXPENSE,
    category: "",
    account_id: "",
    to_account_id: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
    member_id: "",
    tags: [],
  });

  const [errors, setErrors] = useState({});

  // 初始化表单数据
  useEffect(() => {
    if (transaction) {
      setFormData({
        amount: transaction.amount.toString(),
        currency: transaction.currency,
        type: transaction.type,
        category: transaction.category,
        account_id: transaction.account_id,
        to_account_id: transaction.to_account_id || "",
        description: transaction.description,
        date: transaction.date.split("T")[0],
        member_id: transaction.member_id || "",
        tags: transaction.tags || [],
      });
    } else {
      // 重置表单
      setFormData({
        amount: "",
        currency: "CNY",
        type: TRANSACTION_TYPES.EXPENSE,
        category: "",
        account_id: "",
        to_account_id: "",
        description: "",
        date: new Date().toISOString().split("T")[0],
        member_id: "",
        tags: [],
      });
    }
    setErrors({});
  }, [transaction, isOpen]);

  // 加载分类和成员数据
  useEffect(() => {
    if (isOpen) {
      loadCategories();
      loadMembers();
    }
  }, [isOpen, formData.type]);

  const loadCategories = async () => {
    try {
      const response = await getCategories(formData.type, true);
      setCategories(response.data || []);
    } catch (error) {
      console.error(t("transactions.form.errors.loadCategoriesFailed", "加载分类失败:"), error);
    }
  };

  const loadMembers = async () => {
    try {
      const response = await getMembers(true);
      setMembers(response.data || []);
    } catch (error) {
      console.error(t("transactions.form.errors.loadMembersFailed", "加载成员失败:"), error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // 清除对应字段的错误
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    // 当交易类型改变时，重新加载分类
    if (name === "type") {
      setFormData((prev) => ({
        ...prev,
        category: "", // 清空分类选择
        to_account_id:
          value === TRANSACTION_TYPES.TRANSFER ? prev.to_account_id : "", // 转账时保留目标账户
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = t("transactions.form.errors.invalidAmount", "请输入有效的金额");
    }

    if (!formData.type) {
      newErrors.type = t("transactions.form.errors.selectType", "请选择交易类型");
    }

    if (!formData.category) {
      newErrors.category = t("transactions.form.errors.selectCategory", "请选择分类");
    }

    if (!formData.account_id) {
      newErrors.account_id = t("transactions.form.errors.selectAccount", "请选择账户");
    }

    if (
      formData.type === TRANSACTION_TYPES.TRANSFER &&
      !formData.to_account_id
    ) {
      newErrors.to_account_id = t("transactions.form.errors.selectTargetAccount", "转账时请选择目标账户");
    }

    if (
      formData.type === TRANSACTION_TYPES.TRANSFER &&
      formData.account_id === formData.to_account_id
    ) {
      newErrors.to_account_id = t("transactions.form.errors.sameAccount", "源账户和目标账户不能相同");
    }

    if (!formData.date) {
      newErrors.date = t("transactions.form.errors.selectDate", "请选择日期");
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
        amount: parseFloat(formData.amount),
        date: new Date(formData.date).toISOString(),
        to_account_id:
          formData.to_account_id && formData.to_account_id.trim() !== ""
            ? formData.to_account_id
            : null,
        member_id:
          formData.member_id && formData.member_id.trim() !== ""
            ? formData.member_id
            : null,
      };

      if (transaction) {
        await updateTransaction(transaction.id, submitData);
        showSuccess(t("transactions.form.updateSuccess", "交易更新成功"));
      } else {
        await createTransaction(submitData);
        showSuccess(t("transactions.form.createSuccess", "交易创建成功"));
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const accountOptions =
    accounts.length > 0
      ? accounts.map((account) => ({
          value: account.id,
          label: `${account.name} (${account.currency})`,
        }))
      : [{ value: "", label: accountsLoading ? t("common.loading", "加载中...") : t("transactions.form.noAccounts", "暂无可用账户") }];

  const categoryOptions = categories.map((category) => ({
    value: category.name,
    label: category.icon ? `${category.icon} ${category.name}` : category.name,
  }));

  const memberOptions = [
    { value: "", label: t("transactions.form.noMember", "无指定成员") },
    ...members.map((member) => ({
      value: member.id,
      label: member.name,
    })),
  ];

  const typeOptions = Object.entries(TRANSACTION_TYPE_NAMES).map(
    ([value, label]) => ({
      value,
      label: t(`transactions.types.${value}`, label),
    })
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transaction ? t("transactions.form.editTitle", "编辑交易") : t("transactions.form.addTitle", "添加交易")}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label={t("transactions.type", "交易类型")}
            name="type"
            value={formData.type}
            onChange={handleChange}
            options={typeOptions}
            required
            error={errors.type}
          />

          <Input
            label={t("transactions.amount", "金额")}
            type="number"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            placeholder="0.00"
            step="0.01"
            min="0"
            required
            error={errors.amount}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label={t("transactions.category", "分类")}
            name="category"
            value={formData.category}
            onChange={handleChange}
            options={categoryOptions}
            required
            error={errors.category}
            placeholder={t("transactions.form.selectCategory", "请选择分类")}
          />

          <Select
            label={t("transactions.form.currency", "货币")}
            name="currency"
            value={formData.currency}
            onChange={handleChange}
            options={[
              { value: "CNY", label: t("currencies.CNY", "人民币 (CNY)") },
              { value: "USD", label: t("currencies.USD", "美元 (USD)") },
              { value: "EUR", label: t("currencies.EUR", "欧元 (EUR)") },
              { value: "JPY", label: t("currencies.JPY", "日元 (JPY)") },
              { value: "GBP", label: t("currencies.GBP", "英镑 (GBP)") },
              { value: "HKD", label: t("currencies.HKD", "港币 (HKD)") },
              { value: "NZD", label: t("currencies.NZD", "纽元 (NZD)") },
            ]}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label={
              formData.type === TRANSACTION_TYPES.TRANSFER 
                ? t("transactions.form.sourceAccount", "源账户") 
                : t("transactions.account", "账户")
            }
            name="account_id"
            value={formData.account_id}
            onChange={handleChange}
            options={accountOptions}
            required
            error={errors.account_id}
            placeholder={accountsLoading ? t("transactions.form.loadingAccounts", "加载账户中...") : t("transactions.form.selectAccount", "请选择账户")}
            disabled={accountsLoading}
          />

          {formData.type === TRANSACTION_TYPES.TRANSFER && (
            <Select
              label={t("transactions.toAccount", "目标账户")}
              name="to_account_id"
              value={formData.to_account_id}
              onChange={handleChange}
              options={accountOptions}
              required
              error={errors.to_account_id}
              placeholder={accountsLoading ? t("transactions.form.loadingAccounts", "加载账户中...") : t("transactions.form.selectTargetAccount", "请选择目标账户")}
              disabled={accountsLoading}
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t("transactions.date", "日期")}
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
            error={errors.date}
          />

          <Select
            label={t("transactions.member", "成员")}
            name="member_id"
            value={formData.member_id}
            onChange={handleChange}
            options={memberOptions}
            placeholder={t("transactions.form.selectMember", "请选择成员")}
          />
        </div>

        <Input
          label={t("transactions.description", "备注")}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder={t("transactions.form.descriptionPlaceholder", "请输入备注信息")}
          multiline
          rows={3}
        />

        <div className="flex justify-end space-x-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            {t("common.cancel", "取消")}
          </Button>
          <Button type="submit" loading={loading} disabled={loading}>
            {transaction ? t("common.update", "更新") : t("common.create", "创建")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TransactionForm;
