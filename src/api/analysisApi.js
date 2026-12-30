import api from "./api";

// Per-subject performance of a class (admin, or the class master of the class).
export const getSchoolOverview = async (params) => (await api.get("/analysis/school", { params })).data.data;

export const getSubjectAnalysis = async (params) => (await api.get("/analysis/subjects", { params })).data.data;
