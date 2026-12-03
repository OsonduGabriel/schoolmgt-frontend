import api from "./api";

// Resolves to { user, token } (the backend wraps it in { success, message, data }).
export async function login(email, password) {
  const response = await api.post("/auth/login", { email, password });
  return response.data.data;
}
