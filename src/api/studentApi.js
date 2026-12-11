import api from "./api";

// Every function returns the unwrapped `data` from { success, message, data }.
export const getStudents = async () => (await api.get("/students")).data.data;

export const searchStudents = async (keyword) =>
  (await api.get("/students/search", { params: { keyword } })).data.data;

export const getStudentsByClass = async (classId) =>
  (await api.get(`/students/class/${classId}`)).data.data;

export const getStudent = async (id) => (await api.get(`/students/${id}`)).data.data;

// body: { firstName, lastName, gender, dateOfBirth, admissionNumber, classId, email }
export const createStudent = async (body) => (await api.post("/students", body)).data.data;

// Same body (+ optional password). Creates the student AND their login in one step.
// -> { student, account: { email, temporaryPassword? } }
export const createStudentWithAccount = async (body) =>
  (await api.post("/students/with-account", body)).data.data;

// Gives an existing student (one without a login) a login, using the student's email.
// A student with no email yet needs one: pass it as `email` and it is saved on the student too.
// -> { student, account: { email, temporaryPassword? } }
export const createStudentAccount = async (id, email) =>
  (await api.post(`/students/${id}/create-account`, email ? { email } : {})).data.data;

// body: any of { firstName, lastName, gender, dateOfBirth, classId }
export const updateStudent = async (id, body) => (await api.put(`/students/${id}`, body)).data.data;

export const deleteStudent = async (id) => {
  await api.delete(`/students/${id}`);
};
