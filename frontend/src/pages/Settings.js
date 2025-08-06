import React, { useState, useEffect } from "react";
import { Button, Loading, Toast, Modal } from "../components/common";

const Settings = () => {
  const [activeTab, setActiveTab] = useState("backup");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [backups, setBackups] = useState([]);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState(null);

  // Backup options state
  const [backupOptions, setBackupOptions] = useState({
    include_users: true,
    include_accounts: true,
    include_transactions: true,
    include_exchange_rates: true,
    user_only: false,
    compress: true,
  });

  // Restore options state
  const [restoreOptions, setRestoreOptions] = useState({
    restore_users: true,
    restore_accounts: true,
    restore_transactions: true,
    restore_exchange_rates: true,
    clear_existing_data: false,
    user_only: false,
  });

  useEffect(() => {
    if (activeTab === "backup") {
      fetchBackups();
    }
  }, [activeTab]);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Get backup list
  const fetchBackups = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/backup/list", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setBackups(data.data.backups || []);
      } else {
        throw new Error("获取备份列表失败");
      }
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Create backup
  const createBackup = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/backup/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(backupOptions),
      });

      if (response.ok) {
        const data = await response.json();
        showToast("备份创建成功", "success");
        fetchBackups(); // Refresh backup list
      } else {
        const error = await response.json();
        throw new Error(error.error || "创建备份失败");
      }
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Restore backup
  const restoreBackup = async () => {
    if (!selectedBackup) return;

    try {
      setLoading(true);
      const response = await fetch("/api/backup/restore", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          ...restoreOptions,
          backup_file_path: selectedBackup.file_path,
        }),
      });

      if (response.ok) {
        showToast("备份恢复成功", "success");
        setShowRestoreModal(false);
        setSelectedBackup(null);
      } else {
        const error = await response.json();
        throw new Error(error.error || "恢复备份失败");
      }
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  // Download backup
  const downloadBackup = (backup) => {
    const link = document.createElement("a");
    link.href = `/api/backup/download?path=${encodeURIComponent(
      backup.file_path
    )}`;
    link.download = backup.file_path.split("/").pop();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Delete backup
  const deleteBackup = async (backup) => {
    if (!window.confirm("确定要删除这个备份吗？此操作不可恢复。")) {
      return;
    }

    try {
      const response = await fetch(
        `/api/backup/${encodeURIComponent(backup.file_path)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (response.ok) {
        showToast("备份删除成功", "success");
        fetchBackups();
      } else {
        const error = await response.json();
        throw new Error(error.error || "删除备份失败");
      }
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  // Upload backup file
  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("backup_file", file);

    try {
      setLoading(true);
      const response = await fetch("/api/backup/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: formData,
      });

      if (response.ok) {
        showToast("备份文件上传成功", "success");
        fetchBackups();
      } else {
        const error = await response.json();
        throw new Error(error.error || "上传备份文件失败");
      }
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "backup", name: "数据备份", icon: "backup" },
    { id: "profile", name: "个人设置", icon: "profile" },
    { id: "security", name: "安全设置", icon: "security" },
    { id: "preferences", name: "偏好设置", icon: "preferences" },
  ];

  const getTabIcon = (iconName) => {
    const icons = {
      backup: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"
          />
        </svg>
      ),
      profile: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
      ),
      security: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
      ),
      preferences: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
    };
    return icons[iconName] || null;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">系统设置</h1>
          <p className="mt-2 text-gray-600">管理您的账户设置和系统配置</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* 侧边栏导航 */}
          <div className="lg:w-64">
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    activeTab === tab.id
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  {getTabIcon(tab.icon)}
                  <span className="ml-3">{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* 主内容区域 */}
          <div className="flex-1">
            {activeTab === "backup" && (
              <div className="space-y-6">
                {/* 创建备份 */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    创建备份
                  </h3>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={backupOptions.include_users}
                          onChange={(e) =>
                            setBackupOptions({
                              ...backupOptions,
                              include_users: e.target.checked,
                            })
                          }
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          包含用户数据
                        </span>
                      </label>

                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={backupOptions.include_accounts}
                          onChange={(e) =>
                            setBackupOptions({
                              ...backupOptions,
                              include_accounts: e.target.checked,
                            })
                          }
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          包含账户数据
                        </span>
                      </label>

                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={backupOptions.include_transactions}
                          onChange={(e) =>
                            setBackupOptions({
                              ...backupOptions,
                              include_transactions: e.target.checked,
                            })
                          }
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          包含交易数据
                        </span>
                      </label>

                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={backupOptions.include_exchange_rates}
                          onChange={(e) =>
                            setBackupOptions({
                              ...backupOptions,
                              include_exchange_rates: e.target.checked,
                            })
                          }
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          包含汇率数据
                        </span>
                      </label>

                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={backupOptions.user_only}
                          onChange={(e) =>
                            setBackupOptions({
                              ...backupOptions,
                              user_only: e.target.checked,
                            })
                          }
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          仅备份我的数据
                        </span>
                      </label>

                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={backupOptions.compress}
                          onChange={(e) =>
                            setBackupOptions({
                              ...backupOptions,
                              compress: e.target.checked,
                            })
                          }
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          压缩备份文件
                        </span>
                      </label>
                    </div>

                    <div className="flex justify-between items-center">
                      <Button
                        onClick={createBackup}
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {loading ? <Loading size="sm" /> : "创建备份"}
                      </Button>

                      <div>
                        <input
                          type="file"
                          accept=".json,.zip"
                          onChange={handleFileUpload}
                          className="hidden"
                          id="backup-upload"
                        />
                        <label
                          htmlFor="backup-upload"
                          className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                        >
                          上传备份文件
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 备份列表 */}
                <div className="bg-white rounded-lg shadow-sm border">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">
                      备份历史
                    </h3>
                  </div>

                  <div className="p-6">
                    {loading ? (
                      <div className="text-center py-8">
                        <Loading text="加载备份列表..." />
                      </div>
                    ) : backups.length > 0 ? (
                      <div className="space-y-4">
                        {backups.map((backup, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                          >
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {backup.file_path.split("/").pop()}
                              </h4>
                              <p className="text-sm text-gray-500">
                                创建时间:{" "}
                                {new Date(
                                  backup.info.created_at
                                ).toLocaleString("zh-CN")}
                              </p>
                              <p className="text-sm text-gray-500">
                                版本: {backup.info.version} | 用户:{" "}
                                {backup.info.record_counts.users || 0} | 账户:{" "}
                                {backup.info.record_counts.accounts || 0} |
                                交易:{" "}
                                {backup.info.record_counts.transactions || 0}
                              </p>
                            </div>
                            <div className="flex space-x-2">
                              <Button
                                onClick={() => downloadBackup(backup)}
                                variant="outline"
                                size="sm"
                              >
                                下载
                              </Button>
                              <Button
                                onClick={() => {
                                  setSelectedBackup(backup);
                                  setShowRestoreModal(true);
                                }}
                                variant="outline"
                                size="sm"
                              >
                                恢复
                              </Button>
                              <Button
                                onClick={() => deleteBackup(backup)}
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                              >
                                删除
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <svg
                          className="w-12 h-12 text-gray-400 mx-auto mb-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"
                          />
                        </svg>
                        <p className="text-gray-500">暂无备份文件</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "profile" && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  个人设置
                </h3>
                <p className="text-gray-600">个人设置功能正在开发中...</p>
              </div>
            )}

            {activeTab === "security" && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  安全设置
                </h3>
                <p className="text-gray-600">安全设置功能正在开发中...</p>
              </div>
            )}

            {activeTab === "preferences" && (
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  偏好设置
                </h3>
                <p className="text-gray-600">偏好设置功能正在开发中...</p>
              </div>
            )}
          </div>
        </div>

        {/* 恢复备份模态框 */}
        {showRestoreModal && (
          <Modal
            isOpen={showRestoreModal}
            onClose={() => setShowRestoreModal(false)}
            title="恢复备份"
          >
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                您即将恢复备份文件: {selectedBackup?.file_path.split("/").pop()}
              </p>

              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={restoreOptions.restore_users}
                    onChange={(e) =>
                      setRestoreOptions({
                        ...restoreOptions,
                        restore_users: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    恢复用户数据
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={restoreOptions.restore_accounts}
                    onChange={(e) =>
                      setRestoreOptions({
                        ...restoreOptions,
                        restore_accounts: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    恢复账户数据
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={restoreOptions.restore_transactions}
                    onChange={(e) =>
                      setRestoreOptions({
                        ...restoreOptions,
                        restore_transactions: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    恢复交易数据
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={restoreOptions.restore_exchange_rates}
                    onChange={(e) =>
                      setRestoreOptions({
                        ...restoreOptions,
                        restore_exchange_rates: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    恢复汇率数据
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={restoreOptions.clear_existing_data}
                    onChange={(e) =>
                      setRestoreOptions({
                        ...restoreOptions,
                        clear_existing_data: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    清除现有数据
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={restoreOptions.user_only}
                    onChange={(e) =>
                      setRestoreOptions({
                        ...restoreOptions,
                        user_only: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    仅恢复到我的账户
                  </span>
                </label>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <div className="flex">
                  <svg
                    className="w-5 h-5 text-yellow-400 mr-2"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div>
                    <h3 className="text-sm font-medium text-yellow-800">
                      注意
                    </h3>
                    <p className="text-sm text-yellow-700 mt-1">
                      恢复备份可能会覆盖现有数据。请确保您了解此操作的后果。
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <Button
                  onClick={() => setShowRestoreModal(false)}
                  variant="outline"
                >
                  取消
                </Button>
                <Button
                  onClick={restoreBackup}
                  disabled={loading}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {loading ? <Loading size="sm" /> : "确认恢复"}
                </Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Toast 通知 */}
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
};

export default Settings;
