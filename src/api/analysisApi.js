import api from "./api";

// Per-subject performance of a class (admin, or the class master of the class).
export const getSubjectAnalysis = async (params) => (await api.get("/analysis/subjects", { params })).data.data;
