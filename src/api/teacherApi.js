import api from "./api";

// Every function returns the unwrapped `data` from { success, data }.
// The list is paged on the server; a school has at most a few hundred teachers,
// so the page asks for them all at once and pages in the browser.
export const getTeachers = async () => (await api.get("/teachers", { params: { limit: 500 } })).data.data;

// body: { firstName, lastName, email, staffId, department?, phone?, qualification?, password?,
//         assignments?: [{ subjectId, classIds: [...] }] }
// Creates the teacher AND their login in one step.
// -> { teacher, account: { email, temporaryPassword? } }
export const createTeacherWithAccount = async (body) =>
  (await api.post("/teachers/with-account", body)).data.data;

// body: any of { staffId, department, phone, qualification }
export const updateTeacher = async (id, body) => (await api.put(`/teachers/${id}`, body)).data.data;

export const deleteTeacher = async (id) => {
  await api.delete(`/teachers/${id}`);
};

export const teacherName = (t) => (t?.User ? `${t.User.firstName} ${t.User.lastName}` : "Unknown teacher");
