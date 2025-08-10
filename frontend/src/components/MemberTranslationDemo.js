import React from "react";
import { useTranslation } from "react-i18next";
import { useMemberTranslation } from "../hooks/useMemberTranslation";

/**
 * 成员翻译演示组件
 * 用于测试系统预设成员的翻译功能
 */
const MemberTranslationDemo = () => {
  const { t, i18n } = useTranslation();
  const { getMemberDisplayName, isSystemMember, getPresetMembers } =
    useMemberTranslation();

  // 测试成员列表
  const testMembers = [
    // 系统预设成员（应该被翻译）
    { name: "父亲", avatar: "👨", isSystem: true },
    { name: "母亲", avatar: "👩", isSystem: true },
    { name: "丈夫", avatar: "👨", isSystem: true },
    { name: "妻子", avatar: "👩", isSystem: true },
    { name: "儿子", avatar: "👦", isSystem: true },
    { name: "女儿", avatar: "👧", isSystem: true },
    { name: "爷爷", avatar: "👴", isSystem: true },
    { name: "奶奶", avatar: "👵", isSystem: true },
    { name: "哥哥", avatar: "👨", isSystem: true },
    { name: "姐姐", avatar: "👩", isSystem: true },
    { name: "朋友", avatar: "👤", isSystem: true },
    { name: "同事", avatar: "👔", isSystem: true },
    { name: "管理员", avatar: "👨‍💼", isSystem: true },

    // 自定义成员（不应该被翻译）
    { name: "小明", avatar: "👦", isSystem: false },
    { name: "张三", avatar: "👨", isSystem: false },
    { name: "李四", avatar: "👩", isSystem: false },
    { name: "John", avatar: "👨", isSystem: false },
    { name: "我的自定义成员", avatar: "👤", isSystem: false },
  ];

  const toggleLanguage = () => {
    const newLang = i18n.language === "zh" ? "en" : "zh";
    i18n.changeLanguage(newLang);
  };

  const presetMembers = getPresetMembers();

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-4">
          成员翻译演示 / Member Translation Demo
        </h2>
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleLanguage}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            切换语言 / Switch Language ({i18n.language})
          </button>
          <span className="text-sm text-gray-600">
            当前语言 / Current Language:{" "}
            {i18n.language === "zh" ? "中文" : "English"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 系统预设成员 */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-green-600">
            系统预设成员 (应该被翻译) / System Members (Should be translated)
          </h3>
          <div className="space-y-3">
            {testMembers
              .filter((member) => member.isSystem)
              .map((member, index) => (
                <div
                  key={index}
                  className="p-4 bg-green-50 rounded-lg border border-green-200"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">{member.avatar}</div>
                      <div>
                        <div className="font-medium text-lg">
                          {getMemberDisplayName(member.name)}
                        </div>
                        <div className="text-sm text-gray-600">
                          原文 / Original:{" "}
                          <span className="font-mono">{member.name}</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          系统成员 / System:{" "}
                          {isSystemMember(member.name) ? "是/Yes" : "否/No"}
                        </div>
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

        {/* 自定义成员 */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-blue-600">
            自定义成员 (不应该被翻译) / Custom Members (Should NOT be
            translated)
          </h3>
          <div className="space-y-3">
            {testMembers
              .filter((member) => !member.isSystem)
              .map((member, index) => (
                <div
                  key={index}
                  className="p-4 bg-blue-50 rounded-lg border border-blue-200"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">{member.avatar}</div>
                      <div>
                        <div className="font-medium text-lg">
                          {getMemberDisplayName(member.name)}
                        </div>
                        <div className="text-sm text-gray-600">
                          原文 / Original:{" "}
                          <span className="font-mono">{member.name}</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          系统成员 / System:{" "}
                          {isSystemMember(member.name) ? "是/Yes" : "否/No"}
                        </div>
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

      {/* 预设成员列表 */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold mb-4 text-purple-600">
          可用预设成员 / Available Preset Members
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {presetMembers.map((preset, index) => (
            <div
              key={index}
              className="p-3 bg-purple-50 rounded-lg border border-purple-200 text-center"
            >
              <div className="text-2xl mb-2">{preset.avatar}</div>
              <div className="font-medium text-sm">
                {getMemberDisplayName(preset.name)}
              </div>
              <div className="text-xs text-gray-500 mt-1">{preset.name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
        <h4 className="font-semibold text-yellow-800 mb-2">
          测试说明 / Test Instructions:
        </h4>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• 点击"切换语言"按钮来测试翻译效果</li>
          <li>• 系统预设成员应该在不同语言间切换显示名称</li>
          <li>• 自定义成员应该始终显示原始名称，不受语言切换影响</li>
          <li>• 预设成员可以通过"添加预设成员"功能快速添加到系统中</li>
          <li>• Click "Switch Language" to test translation</li>
          <li>
            • System members should change display names between languages
          </li>
          <li>
            • Custom members should always show original names regardless of
            language
          </li>
          <li>
            • Preset members can be quickly added via "Add Preset Member"
            feature
          </li>
        </ul>
      </div>

      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold text-gray-800 mb-2">
          系统预设成员列表 / System Member List:
        </h4>
        <div className="text-sm text-gray-600 grid grid-cols-2 md:grid-cols-4 gap-2">
          {Array.from(
            new Set([
              "父亲",
              "母亲",
              "儿子",
              "女儿",
              "丈夫",
              "妻子",
              "爷爷",
              "奶奶",
              "哥哥",
              "姐姐",
              "弟弟",
              "妹妹",
              "叔叔",
              "阿姨",
              "舅舅",
              "舅妈",
              "姑姑",
              "姑父",
              "管理员",
              "用户",
              "访客",
              "成员",
              "家长",
              "孩子",
              "配偶",
              "朋友",
              "同事",
              "邻居",
              "同学",
            ])
          ).map((name) => (
            <span
              key={name}
              className="font-mono bg-white px-2 py-1 rounded border"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MemberTranslationDemo;
