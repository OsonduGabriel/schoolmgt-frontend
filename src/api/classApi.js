import api from "./api";

// Every function returns the unwrapped `data` from { success, data }.
export const getClasses = async () => (await api.get("/classes")).data.data;

export const getClass = async (id) => (await api.get(`/classes/${id}`)).data.data;

// -> students of one class: [{ id, admissionNumber, firstName, lastName }]
export const getClassStudents = async (id) => (await api.get(`/classes/${id}/students`)).data.data;

// body: { name, arm?, capacity? }  (admin only)
export const createClass = async (body) => (await api.post("/classes", body)).data.data;

// body: any of { name, arm, capacity }  (admin only)
export const updateClass = async (id, body) => (await api.put(`/classes/${id}`, body)).data.data;

// teacherId = a teacher id, or null to remove the class master (admin only)
export const setClassMaster = async (id, teacherId) =>
  (await api.put(`/classes/${id}/class-master`, { teacherId })).data.data;

// Fails with a 400 if the class still has students (the page shows the message).
export const deleteClass = async (id) => {
  await api.delete(`/classes/${id}`);
};

export const classLabel = (c) => (c ? [c.name, c.arm].filter(Boolean).join(" ") : "Unassigned");
