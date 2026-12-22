import api from "./api";

// Report card designs copied from an uploaded Excel file (.xlsx or .xlsm). Admin unless noted.
export const MAX_TEMPLATE_BYTES = 5 * 1024 * 1024;

export const listTemplates = async () => (await api.get("/templates")).data.data;
export const getTemplate = async (id) => (await api.get(`/templates/${id}`)).data.data;
// admin, teacher, student: the design report cards use, or null
export const getActiveTemplate = async () => (await api.get("/templates/active")).data.data;

const post = (path, file, params) =>
  api.post(path, file, { params, headers: { "Content-Type": "application/octet-stream" }, timeout: 90000 });

export const inspectTemplateFile = async (file) => (await post("/templates/inspect", file, { fileName: file.name })).data.data;
export const uploadTemplate = async (file, { name, sheetName } = {}) =>
  (await post("/templates", file, { fileName: file.name, name: name || undefined, sheetName: sheetName || undefined })).data.data;

export const getTemplateSheets = async (id) => (await api.get(`/templates/${id}/sheets`)).data.data;
export const reimportTemplate = async (id, sheetName) => (await api.post(`/templates/${id}/reimport`, { sheetName }, { timeout: 90000 })).data.data;
// the layout after it was edited in the card designer
export const saveTemplateLayout = async (id, layout) => (await api.put(`/templates/${id}/layout`, { layout })).data.data;
export const renameTemplate = async (id, name) => (await api.put(`/templates/${id}`, { name })).data.data;
export const activateTemplate = async (id) => (await api.post(`/templates/${id}/activate`)).data.data;
export const deactivateTemplates = async () => (await api.post("/templates/deactivate")).data;
export const deleteTemplate = async (id) => (await api.delete(`/templates/${id}`)).data;
