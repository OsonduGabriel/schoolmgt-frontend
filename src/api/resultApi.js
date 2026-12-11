import api from "./api";

// Every function returns the unwrapped `data` from { success, data }.
// Totals, grades, remarks, averages and positions are ALWAYS the server's values:
// the frontend never calculates them (backend utils/calculateGrade.js is the source of truth).

export const TERMS = ["First Term", "Second Term", "Third Term"];
export const TERM_ORDER = { "First Term": 1, "Second Term": 2, "Third Term": 3 };
export const MAX_CA = 40;
export const MAX_EXAM = 60;

// Academic years start in September: 2026/2027 from September 2026, 2025/2026 before that.
export function currentSession(date = new Date()) {
  const year = date.getFullYear();
  return date.getMonth() >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
}

// "2026/2027" (the API rejects anything else)
export const isValidSession = (s) => /^\d{4}\/\d{4}$/.test(s);

// The marks-entry sheet: every student of the class with their mark for one subject.
// -> { class, subject, term, session, rows: [{ student: {id, firstName, lastName, admissionNumber},
//      result: { id, caScore, examScore, totalScore, grade, remark } | null }] }
// Admin: any class and subject. Teacher: only assigned ones (403 otherwise).
export const getMarksSheet = async ({ classId, subjectId, term, session }) =>
  (await api.get("/results/sheet", { params: { classId, subjectId, term, session } })).data.data;

// Saves (creates or updates) many marks at once, all or nothing.
// body: { classId, subjectId, term, session, records: [{ studentId, caScore, examScore }] }
// -> { created, updated, unchanged }
export const saveMarks = async (body) => (await api.post("/results/bulk", body)).data.data;

// Class results with positions (admin).
// -> { class, term, session, subjects: [{id,name,code}], rows: [{ student, scores: { [subjectId]:
//      { totalScore, grade } }, subjectCount, total, average, position }] }
export const getClassSummary = async ({ classId, term, session }) =>
  (await api.get("/results/class-summary", { params: { classId, term, session } })).data.data;

// -> { student: {id,name,admissionNumber,email}, term, session, subjects: [{name, code, caScore,
//      examScore, totalScore, grade, remark}], average, subjectCount }
// 404 with a readable message when there are no results for that term and session.
export const getReportCard = async (studentId, term, session) =>
  (await api.get(`/results/report-card/${studentId}/${encodeURIComponent(term)}/${encodeURIComponent(session)}`)).data.data;

// Admin only
export const deleteResult = async (id) => {
  await api.delete(`/results/${id}`);
};
