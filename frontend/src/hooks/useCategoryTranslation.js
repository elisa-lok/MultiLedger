import { useTranslation } from "react-i18next";

/**
 * 分类翻译 Hook
 * 提供智能的分类名称翻译功能，只翻译系统预设的常见分类名称
 */
export const useCategoryTranslation = () => {
  const { t } = useTranslation();

  // 系统预设的分类名称列表（这些分类名称会被翻译）
  const systemCategoryNames = new Set([
    // 收入分类
    "工资", "奖金", "兼职", "投资收益", "其他收入",
    
    // 支出分类  
    "餐饮", "交通", "购物", "娱乐", "医疗", "教育", 
    "住房", "通讯", "投资", "其他", "其他支出",
    
    // 通用分类
    "转账", "收入", "支出", "未分类"
  ]);

  /**
   * 获取分类的显示名称
   * @param {string} categoryName - 分类名称
   * @returns {string} 显示名称
   */
  const getCategoryDisplayName = (categoryName) => {
    if (!categoryName) return "";

    // 检查是否为系统预设分类名称
    if (systemCategoryNames.has(categoryName)) {
      // 尝试翻译系统预设分类
      const translatedName = t(`categories.names.${categoryName}`, categoryName);
      if (translatedName !== categoryName) {
        return translatedName;
      }
    }

    // 自定义分类或翻译失败时，返回原始名称
    return categoryName;
  };

  /**
   * 检查是否为系统预设分类
   * @param {string} categoryName - 分类名称
   * @returns {boolean} 是否为系统预设分类
   */
  const isSystemCategory = (categoryName) => {
    return systemCategoryNames.has(categoryName);
  };

  return {
    getCategoryDisplayName,
    isSystemCategory,
    loading: false // 不需要异步加载
  };
};