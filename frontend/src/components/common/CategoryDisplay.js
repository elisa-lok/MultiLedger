import React from "react";
import { useTranslation } from "react-i18next";

/**
 * 智能分类显示组件
 * 只对默认分类进行国际化翻译，自定义分类保持原始名称
 */
const CategoryDisplay = ({ category, isDefault = false, className = "" }) => {
  const { t } = useTranslation();

  const getDisplayName = () => {
    if (!category) return "";

    // 只对默认分类进行翻译
    if (isDefault) {
      const translatedName = t(`categories.names.${category}`, category);
      // 如果翻译成功（翻译结果与原文不同），返回翻译结果
      if (translatedName !== category) {
        return translatedName;
      }
    }

    // 自定义分类或翻译失败时，返回原始名称
    return category;
  };

  return (
    <span className={className} title={category}>
      {getDisplayName()}
    </span>
  );
};

export default CategoryDisplay;