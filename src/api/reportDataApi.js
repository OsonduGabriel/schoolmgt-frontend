import api from "./api";

// Report-card data built from the grading scheme (admin, teacher, or a student for their own card).
// Averages, totals, ranks, positions, remarks and verdicts are ALWAYS the server's: the layouts
// (src/layout) only arrange and format them.

// One student's card for a term.
// -> { school, term, student, scheme, assessments, subjects[], groups[], summary, profile, remarks, discipline }
// 409 when the school has no grading scheme or the student has no class; a student with no marks
// still gets a card with summary.hasResults === false.
export const getReportData = async (studentId, term, session) =>
  (await api.get(`/report-data/${studentId}/${encodeURIComponent(term)}/${encodeURIComponent(session)}`)).data.data;

// Admin. Every student of a class, best position first (no marks last).
// -> { class, term, session, configured, classSize, cards: [same shape as above] }
export const getClassReportData = async ({ classId, term, session }) =>
  (await api.get("/report-data/class", { params: { classId, term, session } })).data.data;
