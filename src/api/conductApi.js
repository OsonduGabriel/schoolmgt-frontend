import api from "./api";

// Discipline and attendance printed on the report card (admin, or the class master of the class).
export const getConductClasses = async () => (await api.get("/conduct/classes")).data.data;

export const getConduct = async (params) => (await api.get("/conduct", { params })).data.data;

// body: { classId, term, session, records: [{ studentId, punishment, absences, lateness, suspension, dismissal }] }
export const saveConduct = async (body) => (await api.put("/conduct", body)).data.data;
