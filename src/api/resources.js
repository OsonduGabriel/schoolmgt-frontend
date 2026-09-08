import { api } from "./client.js";
import { createResourceApi } from "./resource.js";

export const studentsApi = {
  ...createResourceApi("/students"),
  byClass: (classId) => api.get(`/students/class/${classId}`),
};

export const teachersApi = createResourceApi("/teachers");

export const classesApi = {
  ...createResourceApi("/classes"),
  students: (classId) => api.get(`/classes/${classId}/students`),
};

export const subjectsApi = {
  ...createResourceApi("/subjects"),
  assignTeacher: (subjectId, teacherId) =>
    api.patch(`/subjects/${subjectId}/assign-teacher`, { teacherId }),
};

export const attendanceApi = {
  ...createResourceApi("/attendance"),
  byStudent: (studentId) => api.get(`/attendance/student/${studentId}`),
};

// Note: the API has no GET /results (list-all) route — only get-by-id,
// create, update, delete, transcript, and report-card. Don't call .list().
export const resultsApi = {
  ...createResourceApi("/results"),
  transcript: (studentId) => api.get(`/results/transcript/${studentId}`),
  reportCard: (studentId, term, session) =>
    api.get(`/results/report-card/${studentId}/${term}/${session}`),
};
