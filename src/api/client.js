const BASE_URL = import.meta.env.VITE_API_URL || "/api/v1";

// Thrown for any non-2xx response, carrying the API's own error message.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = () => {};
// Lets AuthContext register a callback (e.g. log out + redirect) that
// fires whenever the API says the token is missing, invalid, or expired.
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = localStorage.getItem("token");
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // The API replies with { success, message, data } on every route.
  const payload = await res.json().catch(() => ({}));

  if (res.status === 401) {
    onUnauthorized();
  }

  if (!res.ok || payload.success === false) {
    throw new ApiError(payload.message || "Request failed.", res.status);
  }

  return payload.data ?? payload;
}

export const api = {
  get: (path) => request(path),
  post: (path, body, opts) => request(path, { method: "POST", body, ...opts }),
  put: (path, body) => request(path, { method: "PUT", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  del: (path) => request(path, { method: "DELETE" }),
};
