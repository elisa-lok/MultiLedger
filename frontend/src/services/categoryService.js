// Category related API service

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

// Get authentication headers
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

// Handle API response
const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "请求失败");
  }
  return response.json();
};

// Create category
export const createCategory = async (categoryData) => {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(categoryData),
  });
  return handleResponse(response);
};

// Get category details
export const getCategory = async (id) => {
  const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// Get category list
export const getCategories = async (type = null, isActive = null) => {
  const params = new URLSearchParams();
  if (type) params.append("type", type);
  if (isActive !== null) params.append("is_active", isActive.toString());

  const response = await fetch(`${API_BASE_URL}/categories?${params}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// Update category
export const updateCategory = async (id, categoryData) => {
  const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(categoryData),
  });
  return handleResponse(response);
};

// Delete category
export const deleteCategory = async (id) => {
  const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// Category type constants
export const CATEGORY_TYPES = {
  INCOME: "income",
  EXPENSE: "expense",
};

// Category type display names - will be handled by i18n
export const CATEGORY_TYPE_NAMES = {
  [CATEGORY_TYPES.INCOME]: "income",
  [CATEGORY_TYPES.EXPENSE]: "expense",
};

// Default category icons
export const DEFAULT_CATEGORY_ICONS = {
  // Income category icons
  income: {
    salary: "💰",
    bonus: "🎁",
    investment: "📈",
    partTime: "💼",
    otherIncome: "💵",
  },
  // Expense category icons
  expense: {
    food: "🍽️",
    transport: "🚗",
    shopping: "🛍️",
    entertainment: "🎮",
    medical: "🏥",
    education: "📚",
    housing: "🏠",
    communication: "📱",
    otherExpense: "💸",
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
