import api from "./api";

// Read-only helper for class dropdowns. Sanni owns the full classes API:
// merge this into her classApi.js when her branch lands.
export const getClasses = async () => (await api.get("/classes")).data.data;

export const classLabel = (c) => (c ? [c.name, c.arm].filter(Boolean).join(" ") : "Unassigned");
