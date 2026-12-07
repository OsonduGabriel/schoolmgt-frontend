import api from "./api";

// Resolves to { user, school, token } (the backend wraps it in { success, message, data }).
// `school` is { id, name, code }, or null for the platform's super admin.
export async function login(email, password) {
  const response = await api.post("/auth/login", { email, password });
  return response.data.data;
}

// Change the logged-in user's own password.
export async function changePassword(currentPassword, newPassword) {
  const response = await api.put("/auth/password", { currentPassword, newPassword });
  return response.data;
}
