// 认证相关工具函数

// API 基础 URL
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

// 存储 token
export const setToken = (token) => {
  localStorage.setItem('token', token);
};

// 获取 token
export const getToken = () => {
  return localStorage.getItem('token');
};

// 移除 token
export const removeToken = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// 存储用户信息
export const setUser = (user) => {
  localStorage.setItem('user', JSON.stringify(user));
};

// 获取用户信息
export const getUser = () => {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
};

// 检查是否已登录
export const isAuthenticated = () => {
  const token = getToken();
  if (!token) return false;
  
  try {
    // 简单检查 token 是否过期（这里可以添加更复杂的验证）
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch (error) {
    return false;
  }
};

// 登录 API
export const login = async (credentials) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || '登录失败');
  }

  const data = await response.json();
  
  // 存储 token 和用户信息
  if (data.token && data.token.access_token) {
    setToken(data.token.access_token);
  }
  if (data.user) {
    setUser(data.user);
  }

  return data;
};

// 注册 API
export const register = async (userData) => {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || '注册失败');
  }

  const data = await response.json();
  
  // 注册成功后自动登录
  if (data.token && data.token.access_token) {
    setToken(data.token.access_token);
  }
  if (data.user) {
    setUser(data.user);
  }

  return data;
};

// 登出
export const logout = async () => {
  try {
    // 可以调用后端登出 API
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`,
      },
    });
  } catch (error) {
    console.error('Logout API error:', error);
  } finally {
    // 无论 API 调用是否成功，都清除本地存储
    removeToken();
  }
};

// 刷新 token
export const refreshToken = async () => {
  const token = getToken();
  if (!token) throw new Error('No token available');

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Token refresh failed');
  }

  const data = await response.json();
  if (data.token) {
    setToken(data.token);
  }

  return data;
};

// 获取当前用户信息
export const getCurrentUser = async () => {
  const token = getToken();
  if (!token) throw new Error('No token available');

  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to get user info');
  }

  const user = await response.json();
  setUser(user);
  return user;
};

// 验证表单数据
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password) => {
  // 至少8位，包含字母和数字
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
};

export const validateUsername = (username) => {
  // 3-20位，只能包含字母、数字和下划线
  return /^[a-zA-Z0-9_]{3,20}$/.test(username);
};

export default {
  setToken,
  getToken,
  removeToken,
  setUser,
  getUser,
  isAuthenticated,
  login,
  register,
  logout,
  refreshToken,
  getCurrentUser,
  validateEmail,
  validatePassword,
  validateUsername,
};