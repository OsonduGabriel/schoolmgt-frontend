import { api } from "./client.js";

// Builds the standard list/create/update/delete calls for a REST
// resource that follows the API's conventions (GET/POST /x, GET/PUT/DELETE /x/:id).
export function createResourceApi(basePath) {
  return {
    list: (query = "") => api.get(`${basePath}${query}`),
    getById: (id) => api.get(`${basePath}/${id}`),
    create: (payload) => api.post(basePath, payload),
    update: (id, payload) => api.put(`${basePath}/${id}`, payload),
    remove: (id) => api.del(`${basePath}/${id}`),
  };
}
