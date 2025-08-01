// 分类相关API服务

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

// 创建分类
export const createCategory = async (categoryData) => {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(categoryData),
  });
  return handleResponse(response);
};

// 获取分类详情
export const getCategory = async (id) => {
  const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 获取分类列表
export const getCategories = async (type = null, isActive = null) => {
  const params = new URLSearchParams();
  if (type) params.append('type', type);
  if (isActive !== null) params.append('is_active', isActive.toString());

  const response = await fetch(`${API_BASE_URL}/categories?${params}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 更新分类
export const updateCategory = async (id, categoryData) => {
  const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(categoryData),
  });
  return handleResponse(response);
};

// 删除分类
export const deleteCategory = async (id) => {
  const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 分类类型常量
export const CATEGORY_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
};

// 分类类型显示名称
export const CATEGORY_TYPE_NAMES = {
  [CATEGORY_TYPES.INCOME]: '收入分类',
  [CATEGORY_TYPES.EXPENSE]: '支出分类',
};

// 默认分类图标
export const DEFAULT_CATEGORY_ICONS = {
  // 收入分类图标
  income: {
    '工资': '💰',
    '奖金': '🎁',
    '投资收益': '📈',
    '兼职': '💼',
    '其他收入': '💵',
  },
  // 支出分类图标
  expense: {
    '餐饮': '🍽️',
    '交通': '🚗',
    '购物': '🛍️',
    '娱乐': '🎮',
    '医疗': '🏥',
    '教育': '📚',
    '住房': '🏠',
    '通讯': '📱',
    '其他支出': '💸',
  },
};

export default {
  createCategory,
  getCategory,
  getCategories,
  updateCategory,
  deleteCategory,
  CATEGORY_TYPES,
  CATEGORY_TYPE_NAMES,
  DEFAULT_CATEGORY_ICONS,
};