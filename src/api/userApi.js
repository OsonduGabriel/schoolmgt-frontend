import api from "./api";

// Logins inside the admin's own school.

// role is optional: "admin" | "teacher" | "student"
export const getUsers = async (role) =>
  (await api.get("/users", { params: role ? { role } : {} })).data.data;

// body: { firstName, lastName, email, role: "teacher" | "student", password? }
// -> { user, temporaryPassword? }
export const createUser = async (body) => (await api.post("/users", body)).data.data;

// -> { temporaryPassword? } (only when the server generated one). Teachers and students only.
export const resetUserPassword = async (id, newPassword) =>
  (await api.post(`/users/${id}/reset-password`, newPassword ? { newPassword } : {})).data.data;
