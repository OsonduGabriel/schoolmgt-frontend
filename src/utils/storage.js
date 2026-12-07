// One place for the localStorage keys, so every file uses the same ones.
export const TOKEN_KEY = "pandaEduToken";
export const USER_KEY = "pandaEduUser";
export const SCHOOL_KEY = "pandaEduSchool";
const FLASH_KEY = "pandaEduFlash";

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

// { id, name, code } of the logged-in user's school, or null (the super admin has none)
export const getStoredSchool = () => {
  try {
    const raw = localStorage.getItem(SCHOOL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

export const saveSession = (token, user, school = null) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (school) localStorage.setItem(SCHOOL_KEY, JSON.stringify(school));
    else localStorage.removeItem(SCHOOL_KEY);
  } catch { /* storage blocked: session lives only in memory */ }
};

export const clearSession = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(SCHOOL_KEY);
  } catch { /* ignore */ }
};

// A message to show on the login page after the session was ended for the user
// (expired token, suspended school). Read once, then forgotten.
export const setFlash = (message) => {
  try { sessionStorage.setItem(FLASH_KEY, message); } catch { /* ignore */ }
};

export const takeFlash = () => {
  try {
    const message = sessionStorage.getItem(FLASH_KEY);
    if (message) sessionStorage.removeItem(FLASH_KEY);
    return message || "";
  } catch { return ""; }
};

// Reads the "exp" claim of a JWT (seconds since epoch). The token is only
// decoded, not verified: the server is what really checks it.
export const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp ? payload.exp * 1000 <= Date.now() : false;
  } catch {
    return true;
  }
};
