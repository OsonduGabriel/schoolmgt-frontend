
import api from "./api";

// Send login details to the backend
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);

  return response.data;
};
