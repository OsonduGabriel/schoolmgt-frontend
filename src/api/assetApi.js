import api from "./api";

// Pictures of the school: logo, crest, signature, stamp. Admin writes; everyone of the school reads.
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const ASSET_KINDS = [
  { id: "logo", label: "School logo" },
  { id: "crest", label: "Crest" },
  { id: "signature", label: "Signature" },
  { id: "stamp", label: "Stamp" },
];

export const listAssets = async () => (await api.get("/assets")).data.data;

export const uploadAsset = async (file, kind) =>
  (await api.post("/assets", file, { params: { kind, name: file.name }, headers: { "Content-Type": "application/octet-stream" } })).data.data;

export const deleteAsset = async (id) => (await api.delete(`/assets/${id}`)).data;

// The image needs the login token, so it is fetched and shown through an object URL
export const fetchAssetUrl = async (id) => {
  const res = await api.get(`/assets/${id}/content`, { responseType: "blob" });
  return URL.createObjectURL(res.data);
};
