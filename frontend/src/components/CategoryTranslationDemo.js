import React from "react";
import { useTranslation } from "react-i18next";
import { useCategoryTranslation } from "../hooks/useCategoryTranslation";

/**
 * 分类翻译演示组件
 * 用于测试系统预设分类的翻译功能
 */
const CategoryTranslationDemo = () => {
  const { t, i18n } = useTranslation();
  const { getCategoryDisplayName, isSystemCategory } = useCategoryTranslation();

  // 测试分类列表
  const testCategories = [
    // 系统预设分类（应该被翻译）
    { name: "工资", type: "income", isSystem: true },
    { name: "奖金", type: "income", isSystem: true },
    { name: "投资收益", type: "income", isSystem: true },
    { name: "餐饮", type: "expense", isSystem: true },
    { name: "交通", type: "expense", isSystem: true },
    { name: "购物", type: "expense", isSystem: true },
    { name: "娱乐", type: "expense", isSystem: true },
    { name: "医疗", type: "expense", isSystem: true },
    { name: "教育", type: "expense", isSystem: true },
    { name: "其他支出", type: "expense", isSystem: true },
    
    // 自定义分类（不应该被翻译）
    { name: "我的自定义分类", type: "expense", isSystem: false },
    { name: "特殊收入", type: "income", isSystem: false },
    { name: "My Custom Category", type: "expense", isSystem: false },
  ];

  const toggleLanguage = () => {
    const newLang = i18n.language === "zh" ? "en" : "zh";
    i18n.changeLanguage(newLang);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-4">
          分类翻译演示 / Category Translation Demo
        </h2>
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleLanguage}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            切换语言 / Switch Language ({i18n.language})
          </button>
          <span className="text-sm text-gray-600">
            当前语言 / Current Language: {i18n.language === "zh" ? "中文" : "English"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 系统预设分类 */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-green-600">
            系统预设分类 (应该被翻译) / System Categories (Should be translated)
          </h3>
          <div className="space-y-3">
            {testCategories
              .filter(cat => cat.isSystem)
              .map((category, index) => (
                <div key={index} className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-lg">
                        {getCategoryDisplayName(category.name)}
                      </div>
                      <div className="text-sm text-gray-600">
                        原文 / Original: <span className="font-mono">{category.name}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        类型 / Type: {category.type} | 
                        系统分类 / System: {isSystemCategory(category.name) ? "是/Yes" : "否/No"}
                      </div>
                    </div>
                    <span className="px-2 py-1 bg-green-200 text-green-800 text-xs rounded">
                      系统 / System
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* 自定义分类 */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-blue-600">
            自定义分类 (不应该被翻译) / Custom Categories (Should NOT be translated)
          </h3>
          <div className="space-y-3">
            {testCategories
              .filter(cat => !cat.isSystem)
              .map((category, index) => (
                <div key={index} className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-lg">
                        {getCategoryDisplayName(category.name)}
                      </div>
                      <div className="text-sm text-gray-600">
                        原文 / Original: <span className="font-mono">{category.name}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        类型 / Type: {category.type} | 
                        系统分类 / System: {isSystemCategory(category.name) ? "是/Yes" : "否/No"}
                      </div>
                    </div>
                    <span className="px-2 py-1 bg-blue-200 text-blue-800 text-xs rounded">
                      自定义 / Custom
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-8 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
        <h4 className="font-semibold text-yellow-800 mb-2">
          测试说明 / Test Instructions:
        </h4>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• 点击"切换语言"按钮来测试翻译效果</li>
          <li>• 系统预设分类应该在不同语言间切换显示名称</li>
          <li>• 自定义分类应该始终显示原始名称，不受语言切换影响</li>
          <li>• Click "Switch Language" to test translation</li>
          <li>• System categories should change display names between languages</li>
          <li>• Custom categories should always show original names regardless of language</li>
        </ul>
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold text-gray-800 mb-2">
          系统预设分类列表 / System Category List:
        </h4>
        <div className="text-sm text-gray-600 grid grid-cols-2 md:grid-cols-4 gap-2">
          {Array.from(new Set([
            "工资", "奖金", "兼职", "投资收益", "其他收入",
            "餐饮", "交通", "购物", "娱乐", "医疗", "教育", 
            "住房", "通讯", "投资", "其他", "其他支出",
            "转账", "收入", "支出", "未分类"
          ])).map(name => (
            <span key={name} className="font-mono bg-white px-2 py-1 rounded border">
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryTranslationDemo;