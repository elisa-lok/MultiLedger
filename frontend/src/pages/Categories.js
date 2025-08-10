import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../hooks/useCategoryTranslation";
import { Button, Input, Select, Modal } from "../components/common";
import { useToast } from "../components/Toast";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  CATEGORY_TYPES,
  CATEGORY_TYPE_NAMES,
  DEFAULT_CATEGORY_ICONS,
} from "../services/categoryService";

// Utility function to translate category names
const useCategoryNameTranslation = () => {
  const { t } = useTranslation();

  // Mapping from Chinese category names to English keys
  const chineseToEnglishKeyMap = {
    // Basic categories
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
    // Extended categories
    奖金: "bonus",
    兼职: "partTime",
    投资收益: "investmentIncome",
    其他收入: "otherIncome",
    生活费: "livingExpenses",
    房租: "rent",
    水电费: "utilities",
    网费: "internet",
    手机费: "mobile",
    保险: "insurance",
    服装: "clothing",
    美容: "beauty",
    健身: "fitness",
    旅游: "travel",
    礼品: "gifts",
    慈善: "charity",
    税费: "taxes",
    维修: "maintenance",
    其他支出: "otherExpenses",
    // Common variations
    工资收入: "salary",
    薪水: "salary",
    交通费: "transport",
    出行: "transport",
    吃饭: "food",
    用餐: "food",
    购买: "shopping",
    消费: "shopping",
  };

  const translateCategoryName = (categoryName) => {
    if (!categoryName) return "";

    // First, try to find English key for Chinese category name
    const englishKey = chineseToEnglishKeyMap[categoryName];
    if (englishKey) {
      return t(`categories.names.${englishKey}`, categoryName);
    }

    // If it's already an English key, use it directly
    const translatedName = t(`categories.names.${categoryName}`, categoryName);
    if (translatedName !== categoryName) {
      return translatedName;
    }

    // If no translation found, return original name
    return categoryName;
  };

  return { translateCategoryName };
};

const Categories = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const { getCategoryDisplayName, isSystemCategory } = useCategoryTranslation();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [activeTab, setActiveTab] = useState(CATEGORY_TYPES.EXPENSE);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const response = await getCategories();
      setCategories(response.data || []);
    } catch (error) {
      showError(
        t("categories.messages.loadFailed", "加载分类失败") +
          ": " +
          error.message
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setShowForm(true);
  };

  const handleDelete = async (category) => {
    if (
      !window.confirm(
        t("categories.messages.confirmDelete", `确定要删除分类"{{name}}"吗？`, {
          name: getCategoryDisplayName(category.name),
        })
      )
    ) {
      return;
    }

    try {
      await deleteCategory(category.id);
      showSuccess(t("categories.messages.deleteSuccess", "分类删除成功"));
      loadCategories();
    } catch (error) {
      showError(
        t("categories.messages.deleteFailed", "删除失败") + ": " + error.message
      );
    }
  };

  const handleFormSuccess = () => {
    loadCategories();
    setShowForm(false);
    setEditingCategory(null);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingCategory(null);
  };

  const filteredCategories = categories.filter(
    (category) => category.type === activeTab
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {t("categories.title", "分类管理")}
        </h1>
        <Button onClick={() => setShowForm(true)}>
          ➕ {t("categories.addCategory", "添加分类")}
        </Button>
      </div>

      {/* Category tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {Object.entries(CATEGORY_TYPE_NAMES).map(([type, name]) => (
            <button
              key={type}
              onClick={() => setActiveTab(type)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === type
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {t(`categories.types.${type}`, name)}
            </button>
          ))}
        </nav>
      </div>

      {/* Category list */}
      <CategoryList
        categories={filteredCategories}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Category form */}
      <CategoryForm
        isOpen={showForm}
        onClose={handleFormClose}
        category={editingCategory}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
};

// Category list component
const CategoryList = ({ categories, loading, onEdit, onDelete }) => {
  const { t } = useTranslation();
  const { getCategoryDisplayName, isSystemCategory } = useCategoryTranslation();
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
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

  if (categories.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-6xl mb-4">📂</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {t("categories.noCategories", "暂无分类")}
        </h3>
        <p className="text-gray-500">
          {t("categories.createFirst", "创建您的第一个分类吧")}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
        {categories.map((category) => (
          <div
            key={category.id}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg"
                  style={{ backgroundColor: category.color || "#6B7280" }}
                >
                  {category.icon || "📁"}
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">
                    {getCategoryDisplayName(category.name)}
                    {isSystemCategory(category.name) && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        {t("categories.systemCategory", "系统")}
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {t("categories.sortOrder", "排序")}: {category.sort_order}
                  </p>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(category)}
                >
                  {t("common.edit", "编辑")}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => onDelete(category)}
                >
                  {t("common.delete", "删除")}
                </Button>
              </div>
            </div>
            {category.description && (
              <p className="text-sm text-gray-600">{category.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Category form component
const CategoryForm = ({ isOpen, onClose, category, onSuccess }) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: CATEGORY_TYPES.EXPENSE,
    color: "#6B7280",
    icon: "",
    description: "",
    sort_order: 0,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        type: category.type,
        color: category.color || "#6B7280",
        icon: category.icon || "",
        description: category.description || "",
        sort_order: category.sort_order || 0,
      });
    } else {
      setFormData({
        name: "",
        type: CATEGORY_TYPES.EXPENSE,
        color: "#6B7280",
        icon: "",
        description: "",
        sort_order: 0,
      });
    }
    setErrors({});
  }, [category, isOpen]);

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
      newErrors.name = t(
        "categories.validation.nameRequired",
        "请输入分类名称"
      );
    }

    if (!formData.type) {
      newErrors.type = t(
        "categories.validation.typeRequired",
        "请选择分类类型"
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
        sort_order: parseInt(formData.sort_order) || 0,
      };

      if (category) {
        await updateCategory(category.id, submitData);
        showSuccess(t("categories.messages.updateSuccess", "分类更新成功"));
      } else {
        await createCategory(submitData);
        showSuccess(t("categories.messages.createSuccess", "分类创建成功"));
      }

      onSuccess();
    } catch (error) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const typeOptions = Object.entries(CATEGORY_TYPE_NAMES).map(
    ([value, label]) => ({
      value,
      label: t(`categories.types.${value}`, label),
    })
  );

  const iconOptions =
    formData.type === CATEGORY_TYPES.INCOME
      ? DEFAULT_CATEGORY_ICONS.income
      : DEFAULT_CATEGORY_ICONS.expense;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        category
          ? t("categories.editCategory", "编辑分类")
          : t("categories.addCategory", "添加分类")
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t("categories.form.name", "分类名称")}
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder={t("categories.form.namePlaceholder", "请输入分类名称")}
            required
            error={errors.name}
          />

          <Select
            label={t("categories.form.type", "分类类型")}
            name="type"
            value={formData.type}
            onChange={handleChange}
            options={typeOptions}
            required
            error={errors.type}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("categories.form.icon", "图标")}
            </label>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(iconOptions).map(([name, icon]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, icon }))}
                  className={`p-2 text-lg border rounded hover:bg-gray-50 ${
                    formData.icon === icon
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-300"
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("categories.form.color", "颜色")}
            </label>
            <input
              type="color"
              name="color"
              value={formData.color}
              onChange={handleChange}
              className="w-full h-10 border border-gray-300 rounded cursor-pointer"
            />
          </div>
        </div>

        <Input
          label={t("categories.form.sortOrder", "排序")}
          type="number"
          name="sort_order"
          value={formData.sort_order}
          onChange={handleChange}
          placeholder="0"
          min="0"
        />

        <Input
          label={t("categories.form.description", "描述")}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder={t(
            "categories.form.descriptionPlaceholder",
            "请输入分类描述"
          )}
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
            {category ? t("common.update", "更新") : t("common.create", "创建")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Categories;
