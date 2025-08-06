// Member related API service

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
    throw new Error(error.error || "Request failed");
  }
  return response.json();
};

// Create member
export const createMember = async (memberData) => {
  const response = await fetch(`${API_BASE_URL}/members`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(memberData),
  });
  return handleResponse(response);
};

// Get member details
export const getMember = async (id) => {
  const response = await fetch(`${API_BASE_URL}/members/${id}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// Get member list
export const getMembers = async (isActive = null) => {
  const params = new URLSearchParams();
  if (isActive !== null) params.append("is_active", isActive.toString());

  const response = await fetch(`${API_BASE_URL}/members?${params}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// Update member
export const updateMember = async (id, memberData) => {
  const response = await fetch(`${API_BASE_URL}/members/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(memberData),
  });
  return handleResponse(response);
};

// Delete member
export const deleteMember = async (id) => {
  const response = await fetch(`${API_BASE_URL}/members/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
};

// Default avatar list
export const DEFAULT_AVATARS = [
  "👤",
  "👨",
  "👩",
  "👦",
  "👧",
  "👴",
  "👵",
  "🧑",
  "👨‍💼",
  "👩‍💼",
  "👨‍🎓",
  "👩‍🎓",
  "👨‍⚕️",
  "👩‍⚕️",
  "👨‍🏫",
  "👩‍🏫",
];

export default {
  createMember,
  getMember,
  getMembers,
  updateMember,
  deleteMember,
  DEFAULT_AVATARS,
};
