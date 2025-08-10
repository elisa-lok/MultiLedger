import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../hooks/useCategoryTranslation";
import { getCategories } from "../services/categoryService";

/**
 * 分类翻译测试组件
 * 用于验证默认分类和自定义分类的翻译行为
 */
const CategoryTranslationTest = () => {
  const { t, i18n } = useTranslation();
  const { getCategoryDisplayName, isDefaultCategory, isSystemPresetCategory } =
    useCategoryTranslation();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (error) {
        console.error("Failed to load categories:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, []);

  const toggleLanguage = () => {
    const newLang = i18n.language === "zh" ? "en" : "zh";
    i18n.changeLanguage(newLang);
  };

  if (loading) {
    return <div className="p-4">Loading categories...</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-4">
          分类翻译测试 / Category Translation Test
        </h2>
        <button
          onClick={toggleLanguage}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          切换语言 / Switch Language ({i18n.language})
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-3 text-green-600">
            系统预设分类 (应该被翻译) / System Preset Categories (Should be
            translated)
          </h3>
          <div className="space-y-2">
            {categories
              .filter((cat) => isSystemPresetCategory(cat.name))
              .map((category) => (
                <div
                  key={category.id}
                  className="p-3 bg-green-50 rounded border"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-medium">
                        {getCategoryDisplayName(
                          category.name,
                          category.is_default
                        )}
                      </span>
                      <span className="text-sm text-gray-500 ml-2">
                        (原文: {category.name})
                      </span>
                    </div>
                    <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">
                      系统预设 / System Preset
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 mt-1">
                    类型: {category.type} | 是否系统预设:{" "}
                    {isSystemPresetCategory(category.name) ? "是" : "否"}
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-3 text-blue-600">
            自定义分类 (不应该被翻译) / Custom Categories (Should NOT be
            translated)
          </h3>
          <div className="space-y-2">
            {categories
              .filter(
                (cat) => !isSystemPresetCategory(cat.name) && !cat.is_default
              )
              .map((category) => (
                <div
                  key={category.id}
                  className="p-3 bg-blue-50 rounded border"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-medium">
                        {getCategoryDisplayName(
                          category.name,
                          category.is_default
                        )}
                      </span>
                      <span className="text-sm text-gray-500 ml-2">
                        (原文: {category.name})
                      </span>
                    </div>
                    <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded">
                      自定义 / Custom
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 mt-1">
                    类型: {category.type} | 是否系统预设:{" "}
                    {isSystemPresetCategory(category.name) ? "是" : "否"}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-yellow-50 rounded border border-yellow-200">
        <h4 className="font-semibold text-yellow-800 mb-2">
          测试说明 / Test Instructions:
        </h4>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• 点击"切换语言"按钮来测试翻译效果</li>
          <li>
            • 系统预设分类（工资、交通、餐饮等）应该在不同语言间切换显示名称
          </li>
          <li>• 自定义分类应该始终显示原始名称，不受语言切换影响</li>
          <li>• 所有分类都可以被删除（如果没有关联交易）</li>
          <li>• Click "Switch Language" to test translation</li>
          <li>
            • System preset categories (salary, transport, food, etc.) should
            change display names between languages
          </li>
          <li>
            • Custom categories should always show original names regardless of
            language
          </li>
          <li>
            • All categories can be deleted (if no associated transactions)
          </li>
        </ul>
      </div>
    </div>
  );
};

export default CategoryTranslationTest;
