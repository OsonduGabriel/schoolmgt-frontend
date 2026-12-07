import api from "./api";

// Platform (super admin) endpoints. Every function returns the unwrapped `data`.

export const getSchools = async (params = {}) =>
  (await api.get("/super/schools", { params })).data.data;

export const getSchool = async (id) => (await api.get(`/super/schools/${id}`)).data.data;

// body: { name, code?, email?, phone?, address?, admin?: { firstName, lastName, email, password? } }
// -> { school, admin?: { user, temporaryPassword? } }
export const createSchool = async (body) => (await api.post("/super/schools", body)).data.data;

export const updateSchool = async (id, body) =>
  (await api.put(`/super/schools/${id}`, body)).data.data;

export const suspendSchool = async (id) =>
  (await api.patch(`/super/schools/${id}/suspend`)).data.data;

export const reactivateSchool = async (id) =>
  (await api.patch(`/super/schools/${id}/reactivate`)).data.data;

// PERMANENT. The school must be suspended and confirmName must be its exact name.
export const deleteSchool = async (id, confirmName) =>
  (await api.delete(`/super/schools/${id}`, { data: { confirmName } })).data.data;

export const getSchoolAdmins = async (id) =>
  (await api.get(`/super/schools/${id}/admins`)).data.data;

// body: { firstName, lastName, email, password? } -> { user, temporaryPassword? }
export const createSchoolAdmin = async (id, body) =>
  (await api.post(`/super/schools/${id}/admins`, body)).data.data;

// -> { temporaryPassword? } (temporaryPassword only when the server generated one)
export const resetSchoolAdminPassword = async (id, userId, newPassword) =>
  (await api.post(`/super/schools/${id}/admins/${userId}/reset-password`, newPassword ? { newPassword } : {})).data.data;

export const removeSchoolAdmin = async (id, userId) => {
  await api.delete(`/super/schools/${id}/admins/${userId}`);
};
