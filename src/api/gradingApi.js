import api from "./api";

// Grading scheme, class subject lists (coefficients) and per-assessment marks.
// Every function returns the unwrapped `data` from { success, data }.
// Averages, totals, remarks, ranks and positions are ALWAYS the server's values:
// the frontend never calculates them.

export const TERMS = ["First Term", "Second Term", "Third Term"];

// The school's scheme, or null until one is set up.
// -> { id, name, combineMethod: "average"|"sum", overallMax, passMark, subjectPassMark, honourRollMin,
//      subjectBands: [{minPercent,label}], subjectBandRules: [{minCoefficient,maxCoefficient,bands}],
//      overallBands: [...], assessments: [{ id, key, label, maxScore, term|null, order }] }
export const getScheme = async () => (await api.get("/grading/scheme")).data.data;

// Admin. body: the same shape (without ids). 409 when it would remove or shrink an assessment that has marks.
export const saveScheme = async (body) => (await api.put("/grading/scheme", body)).data.data;

// Admin. -> [{ id: "frankvic", name, ... }]
export const getPresets = async () => (await api.get("/grading/presets")).data.data;

// Admin. Replaces the scheme with a preset ("frankvic" | "ca_exam"). 409 when marks would be orphaned.
export const applyPreset = async (preset) => (await api.post("/grading/scheme/preset", { preset })).data.data;

// Every subject of the school with this class's settings.
// -> { class, subjects: [{ subjectId, name, code, included, coefficient, groupName, order }] }
export const getClassSubjects = async (classId) => (await api.get(`/classes/${classId}/subjects`)).data.data;

// Admin. Replaces the class's list: subjects = [{ subjectId, coefficient, groupName?, order? }]
export const saveClassSubjects = async (classId, subjects) =>
  (await api.put(`/classes/${classId}/subjects`, { subjects })).data.data;

// Admin. Gives the class the same list as another class.
export const copyClassSubjects = async (classId, fromClassId) =>
  (await api.post(`/classes/${classId}/subjects/copy`, { fromClassId })).data.data;

// The marks sheet of one subject for a whole class (admin, or the assigned teacher).
// -> { class, subject: { id, name, code, coefficient, groupName }, term, session, combineMethod, subjectMax,
//      assessments: [{ id, key, label, maxScore }],
//      rows: [{ student, scores: { KEY: number|null }, hasMarks, average, total, maxTotal, percent, remark, passed, rank }] }
export const getSchemeSheet = async ({ classId, subjectId, term, session }) =>
  (await api.get("/marks/sheet", { params: { classId, subjectId, term, session } })).data.data;

// body: { classId, subjectId, term, session, records: [{ studentId, scores: { KEY: number|null } }] }
// A number saves, null clears. All or nothing. -> { created, updated, unchanged, cleared }
export const saveSchemeMarks = async (body) => (await api.post("/marks/bulk", body)).data.data;

// Admin. Everybody's term calculation for one class.
// -> { class, term, session, configured, assessments, classSize, subjectMax, maxTotal, totalCoef,
//      subjects: [{ subjectId, name, code, coefficient, groupName }], groups, profile,
//      rows: [{ student, subjectResults: { [subjectId]: {...} }, subjectCount, grandTotal, average, position,
//      passedSubjects, passed, appreciation, honourRoll }] }
export const getSchemeClassSummary = async ({ classId, term, session }) =>
  (await api.get("/marks/class-summary", { params: { classId, term, session } })).data.data;
