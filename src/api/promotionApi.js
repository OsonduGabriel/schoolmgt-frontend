import api from "./api";

// End-of-year promotion (admin). `session` is the school year that ended.
export const getPromotion = async (params) => (await api.get("/promotions", { params })).data.data;
export const promoteStudents = async (body) => (await api.post("/promotions", body)).data.data;
export const undoPromotion = async (params) => (await api.delete("/promotions", { params })).data.data;
