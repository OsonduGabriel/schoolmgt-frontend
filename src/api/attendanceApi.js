import api from "./api";

// Every backend success response looks like { success, message?, data }.
// These helpers return just `data`.

// Students of one class (used to build the marking list)
export async function getStudentsByClass(classId) {
  const response = await api.get(`/students/class/${classId}`);
  return response.data.data;
}

// Attendance records, optionally filtered: { classId, date }
// (needs the backend-step3 change; without it the filters are ignored)
export async function getAttendance(filters = {}) {
  const params = {};
  if (filters.classId) params.classId = filters.classId;
  if (filters.date) params.date = filters.date;

  const response = await api.get("/attendance", { params });
  return response.data.data;
}

// Full history for one student
export async function getStudentAttendance(studentId) {
  const response = await api.get(`/attendance/student/${studentId}`);
  return response.data.data;
}

// Create or update many records for one date in a single request.
// records: [{ studentId, status }]. Returns { date, created, updated, unchanged }.
export async function markBulk(date, records) {
  const response = await api.post("/attendance/bulk", { date, records });
  return response.data.data;
}

// Change the status of one existing record
export async function updateAttendance(id, changes) {
  const response = await api.put(`/attendance/${id}`, changes);
  return response.data.data;
}

// Admin only on the backend (teachers get 403)
export async function deleteAttendance(id) {
  const response = await api.delete(`/attendance/${id}`);
  return response.data;
}
