// 交易相关API服务

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080/api";

// 获取认证头
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

// 处理API响应
const handleResponse = async (response) => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "请求失败");
  }
  return response.json();
};

// 创建交易
export const createTransaction = async (transactionData) => {
  const response = await fetch(`${API_BASE_URL}/transactions`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(transactionData),
  });
  return handleResponse(response);
};

// 获取交易详情
export const getTransaction = async (id) => {
  const response = await fetch(`${API_BASE_URL}/transactions/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 更新交易
export const updateTransaction = async (id, transactionData) => {
  const response = await fetch(`${API_BASE_URL}/transactions/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(transactionData),
  });
  return handleResponse(response);
};

// 删除交易
export const deleteTransaction = async (id) => {
  const response = await fetch(`${API_BASE_URL}/transactions/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// 搜索交易
export const searchTransactions = async (searchParams = {}) => {
  const params = new URLSearchParams();

  // 添加搜索参数
  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== "") {
      if (key === "start_date" || key === "end_date") {
        // 日期格式化
        params.append(
          key,
          value instanceof Date ? value.toISOString().split("T")[0] : value
        );
      } else {
        params.append(key, value.toString());
      }
    }
  });

  const response = await fetch(
    `${API_BASE_URL}/transactions/search?${params}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
    }
  );
  return handleResponse(response);
};

// 转账
export const transfer = async (transferData) => {
  const response = await fetch(`${API_BASE_URL}/transactions/transfer`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(transferData),
  });
  return handleResponse(response);
};

// 退款
export const refund = async (refundData) => {
  const response = await fetch(`${API_BASE_URL}/transactions/refund`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(refundData),
  });
  return handleResponse(response);
};

// 交易类型常量
export const TRANSACTION_TYPES = {
  INCOME: "income",
  EXPENSE: "expense",
  TRANSFER: "transfer",
};

// 交易类型显示名称
export const TRANSACTION_TYPE_NAMES = {
  [TRANSACTION_TYPES.INCOME]: "收入",
  [TRANSACTION_TYPES.EXPENSE]: "支出",
  [TRANSACTION_TYPES.TRANSFER]: "转账",
};

export default {
  createTransaction,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  searchTransactions,
  transfer,
  refund,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_NAMES,
};
