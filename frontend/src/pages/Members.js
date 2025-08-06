import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input, Modal } from "../components/common";
import { useToast } from "../components/Toast";
import {
  getMembers,
  createMember,
  updateMember,
  deleteMember,
  DEFAULT_AVATARS,
} from "../services/memberService";

// Utility function to translate member names and related content
const useMemberNameTranslation = () => {
  const { t } = useTranslation();

  // Mapping from Chinese member names/roles to English keys
  const chineseToEnglishKeyMap = {
    // Common member names
    管理员: "administrator",
    用户: "user",
    访客: "guest",
    成员: "member",
    家长: "parent",
    孩子: "child",
    配偶: "spouse",
    父亲: "father",
    母亲: "mother",
    儿子: "son",
    女儿: "daughter",
    爷爷: "grandfather",
    奶奶: "grandmother",
    哥哥: "brother",
    姐姐: "sister",
    朋友: "friend",
    同事: "colleague",
    // Common variations
    爸爸: "father",
    妈妈: "mother",
    老公: "husband",
    老婆: "wife",
    丈夫: "husband",
    妻子: "wife",
  };

  const translateMemberName = (memberName) => {
    if (!memberName) return "";

    // First, try to find English key for Chinese member name
    const englishKey = chineseToEnglishKeyMap[memberName];
    if (englishKey) {
      return t(`members.names.${englishKey}`, memberName);
    }

    // If it's already an English key, use it directly
    const translatedName = t(`members.names.${memberName}`, memberName);
    if (translatedName !== memberName) {
      return translatedName;
    }

    // If no translation found, return original name
    return memberName;
  };

  return { translateMemberName };
};

const Members = () => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const { translateMemberName } = useMemberNameTranslation();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const response = await getMembers();
      setMembers(response.data || []);
    } catch (error) {
      showError(
        t("messages.error.loadFailed", "数据加载失败") + ": " + error.message
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (member) => {
    setEditingMember(member);
    setShowForm(true);
  };

  const handleDelete = async (member) => {
    if (
      !window.confirm(
        t("messages.confirm.deleteMember", `确定要删除成员"{{name}}"吗？`, {
          name: translateMemberName(member.name),
        })
      )
    ) {
      return;
    }

    try {
      await deleteMember(member.id);
      showSuccess(t("messages.success.memberDeleted"));
      loadMembers();
    } catch (error) {
      showError(
        t("messages.error.deleteFailed", "删除失败") + ": " + error.message
      );
    }
  };

  const handleFormSuccess = () => {
    loadMembers();
    setShowForm(false);
    setEditingMember(null);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingMember(null);
  };

  const filteredMembers = members.filter((member) => {
    if (activeFilter === "active") return member.is_active;
    if (activeFilter === "inactive") return !member.is_active;
    return true;
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {t("members.title", "成员管理")}
        </h1>
        <Button onClick={() => setShowForm(true)}>
          ➕ {t("members.addMember", "添加成员")}
        </Button>
      </div>

      {/* Filter buttons */}
      <div className="flex space-x-4">
        <Button
          variant={activeFilter === "all" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("all")}
        >
          {t("members.allMembers", "全部成员")}
        </Button>
        <Button
          variant={activeFilter === "active" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("active")}
        >
          {t("members.activeMembers", "活跃成员")}
        </Button>
        <Button
          variant={activeFilter === "inactive" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveFilter("inactive")}
        >
          {t("members.inactiveMembers", "非活跃成员")}
        </Button>
      </div>

      {/* Member list */}
      <MemberList
        members={filteredMembers}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Member form */}
      <MemberForm
        isOpen={showForm}
        onClose={handleFormClose}
        member={editingMember}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
};

// Member list component
const MemberList = ({ members, loading, onEdit, onDelete }) => {
  const { t } = useTranslation();
  const { translateMemberName } = useMemberNameTranslation();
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

  if (members.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        <div className="text-6xl mb-4">👥</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {t("members.noMembers", "暂无成员")}
        </h3>
        <p className="text-gray-500">
          {t("members.addFirstMember", "添加您的第一个成员吧")}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
        {members.map((member) => (
          <div
            key={member.id}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
                  {member.avatar || "👤"}
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">
                    {translateMemberName(member.name)}
                  </h3>
                  <div className="flex items-center mt-1">
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        member.is_active
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {member.is_active
                        ? t("members.status.active", "活跃")
                        : t("members.status.inactive", "非活跃")}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(member)}
                >
                  {t("common.edit", "编辑")}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => onDelete(member)}
                >
                  {t("common.delete", "删除")}
                </Button>
              </div>
            </div>
            {member.description && (
              <p className="text-sm text-gray-600 mt-2">{member.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Member form component
const MemberForm = ({ isOpen, onClose, member, onSuccess }) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    avatar: "👤",
    is_active: true,
    description: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (member) {
      setFormData({
        name: member.name || "",
        avatar: member.avatar || "👤",
        is_active: member.is_active !== false,
        description: member.description || "",
      });
    } else {
      setFormData({
        name: "",
        avatar: "👤",
        is_active: true,
        description: "",
      });
    }
    setErrors({});
  }, [member, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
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
      newErrors.name = t("members.validation.nameRequired", "请输入成员姓名");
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
      if (member) {
        await updateMember(member.id, formData);
        showSuccess(t("members.messages.updateSuccess", "成员更新成功"));
      } else {
        await createMember(formData);
        showSuccess(t("members.messages.createSuccess", "成员创建成功"));
      }

      onSuccess();
    } catch (error) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        member
          ? t("members.editMember", "编辑成员")
          : t("members.addMember", "添加成员")
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t("members.form.name", "姓名")}
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder={t("members.form.namePlaceholder", "请输入成员姓名")}
          required
          error={errors.name}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t("members.form.avatar", "头像")}
          </label>
          <div className="grid grid-cols-8 gap-2">
            {DEFAULT_AVATARS.map((avatar) => (
              <button
                key={avatar}
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, avatar }))}
                className={`p-2 text-lg border rounded hover:bg-gray-50 ${
                  formData.avatar === avatar
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300"
                }`}
              >
                {avatar}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="is_active"
            name="is_active"
            checked={formData.is_active}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label
            htmlFor="is_active"
            className="ml-2 block text-sm text-gray-900"
          >
            {t("members.form.activeStatus", "活跃成员")}
          </label>
        </div>

        <Input
          label={t("members.form.description", "备注")}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder={t(
            "members.form.descriptionPlaceholder",
            "请输入备注信息"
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
            {member ? t("common.update", "更新") : t("common.create", "创建")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Members;
