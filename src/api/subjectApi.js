import api from "./api";

export const getSubjects = async () => (await api.get("/subjects")).data.data;

// body: { name, code }
export const createSubject = async (body) => (await api.post("/subjects", body)).data.data;

// body: any of { name, code }
export const updateSubject = async (id, body) => (await api.put(`/subjects/${id}`, body)).data.data;

// Fails with a readable message if results already use the subject.
export const deleteSubject = async (id) => {
  await api.delete(`/subjects/${id}`);
};
