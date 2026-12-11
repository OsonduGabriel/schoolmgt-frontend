import api from "./api";

// An assignment means: this teacher teaches this subject in this class.
// Each one comes back as { id, teacherId, subjectId, classId,
//   teacher: { id, staffId, User: { firstName, lastName, email } },
//   subject: { id, name, code }, class: { id, name, arm, capacity } }

// filters: any of { teacherId, subjectId, classId } (admin)
export const getAssignments = async (filters = {}) =>
  (await api.get("/assignments", { params: filters })).data.data;

// Give a teacher one subject in one or more classes (admin).
// A class where another teacher already has the subject is refused with a 409 message.
export const assignTeacher = async ({ teacherId, subjectId, classIds }) =>
  (await api.post("/assignments", { teacherId, subjectId, classIds })).data.data;

export const removeAssignment = async (id) => {
  await api.delete(`/assignments/${id}`);
};

// The logged-in teacher's own subjects and classes (teacher)
export const getMyAssignments = async () => (await api.get("/teachers/me/assignments")).data.data;

// Group a flat list into [{ subject, classes: [{ assignmentId, class }] }], sorted for display
export function groupBySubject(assignments) {
  const map = new Map();
  for (const a of assignments) {
    if (!map.has(a.subjectId)) map.set(a.subjectId, { subject: a.subject, classes: [] });
    map.get(a.subjectId).classes.push({ assignmentId: a.id, class: a.class });
  }
  const label = (c) => [c?.name, c?.arm].filter(Boolean).join(" ");
  return [...map.values()]
    .map((g) => ({ ...g, classes: g.classes.sort((x, y) => label(x.class).localeCompare(label(y.class), undefined, { numeric: true })) }))
    .sort((x, y) => (x.subject?.name || "").localeCompare(y.subject?.name || ""));
}
