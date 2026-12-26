import api from "./api";

// The signed-in user's own school. Only an admin may save.
export const getSchool = async () => (await api.get("/school")).data.data;
export const saveSchool = async (body) => (await api.put("/school", body)).data.data;
