// 成员相关API服务

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

// 获取认证头
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
};

// 处理API响应
const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || '请求失败');
  }
  return response.json();
};

// 创建成员
export const createMember = async (memberData) => {
  const response = await fetch(`${API_BASE_URL}/members`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(memberData),
  });
  return handleResponse(response);
};

// 获取成员详情
export const getMember = async (id) => {
  const response = await fetch(`${API_BASE_URL}/members/${id}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 获取成员列表
export const getMembers = async (isActive = null) => {
  const params = new URLSearchParams();
  if (isActive !== null) params.append('is_active', isActive.toString());

  const response = await fetch(`${API_BASE_URL}/members?${params}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 更新成员
export const updateMember = async (id, memberData) => {
  const response = await fetch(`${API_BASE_URL}/members/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(memberData),
  });
  return handleResponse(response);
};

// 删除成员
export const deleteMember = async (id) => {
  const response = await fetch(`${API_BASE_URL}/members/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 默认头像列表
export const DEFAULT_AVATARS = [
  '👤', '👨', '👩', '👦', '👧', '👴', '👵',
  '🧑', '👨‍💼', '👩‍💼', '👨‍🎓', '👩‍🎓',
  '👨‍⚕️', '👩‍⚕️', '👨‍🏫', '👩‍🏫',
];

export default {
  createMember,
  getMember,
  getMembers,
  updateMember,
  deleteMember,
  DEFAULT_AVATARS,
};