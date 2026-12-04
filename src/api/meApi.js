import api from "./api";

// Endpoints for the logged-in STUDENT. The backend works out who is asking
// from the JWT, so no student id is sent. These need backend-step4.

// The student record linked to this account, with the class name in `SchoolClass`
export async function getMyProfile() {
  const response = await api.get("/students/me");
  return response.data.data;
}

// My attendance history, newest first
export async function getMyAttendance() {
  const response = await api.get("/attendance/me");
  return response.data.data;
}

// My results: { student, results[] } where each result has Subject { name, code }.
// The backend rejects any studentId that is not the caller's own (403).
export async function getMyTranscript(studentId) {
  const response = await api.get(`/results/transcript/${studentId}`);
  return response.data.data;
}
