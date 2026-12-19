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

// -> { student: {id,name,admissionNumber,email,gender,dateOfBirth,className}, school: {name,address,phone,email},
//      term, session, subjects: [{name, code, teachers[], caScore, examScore, totalScore, grade, remark,
//      rank, rankedStudents}], total, maxTotal, average, averageGrade, averageRemark, subjectCount,
//      passMark, passed, passedSubjects, gradingScale: [{min,max,grade,remark}], classSize, position,
//      classProfile: {average, highestAverage, lowestAverage, percentPassed, studentsWithResults},
//      teacherRemark, principalRemark }
// Position, ranks and the class profile are the server's. 404 with a readable message when there
// are no results for that term and session.
export const getReportCard = async (studentId, term, session) =>
  (await api.get(`/results/report-card/${studentId}/${encodeURIComponent(term)}/${encodeURIComponent(session)}`)).data.data;

// Admin only
export const deleteResult = async (id) => {
  await api.delete(`/results/${id}`);
};

// Remarks of a class for one term and session (admin, or a teacher of that class).
// -> { class, term, session, rows: [{ student: {id,firstName,lastName,admissionNumber},
//      teacherRemark, principalRemark }] }   (empty text when none)
export const getRemarks = async ({ classId, term, session }) =>
  (await api.get("/results/remarks", { params: { classId, term, session } })).data.data;

// body: { classId, term, session, records: [{ studentId, teacherRemark?, principalRemark? }] }
// A field that is left out is not changed, an empty text clears it. Teachers may only send
// teacherRemark (principalRemark is admin only). -> { saved }
export const saveRemarks = async (body) => (await api.put("/results/remarks", body)).data.data;

// A student's whole academic record.
// -> { student, school, passMark, overallAverage, terms: [{ session, term, subjects: [{name, code,
//      caScore, examScore, totalScore, grade, remark}], subjectCount, total, average, passedSubjects }],
//      results: [...] }
export const getTranscript = async (studentId) => (await api.get(`/results/transcript/${studentId}`)).data.data;

export const MAX_REMARK = 500;
