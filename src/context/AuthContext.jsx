import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import * as authApi from "../api/authApi";
import {
  getToken, getStoredUser, saveSession, clearSession, isTokenExpired,
} from "../utils/storage";

export const AuthContext = createContext(null);

// Restore a saved session on refresh, but only if the token has not expired.
function restoreSession() {
  const token = getToken();
  const user = getStoredUser();
  if (token && user && !isTokenExpired(token)) return { token, user };
  clearSession();
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(restoreSession);

  const login = useCallback(async (email, password) => {
    const { user, token } = await authApi.login(email, password);
    saveSession(token, user);
    setSession({ token, user });
    return user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession({ token: null, user: null });
  }, []);

  // api.js fires this when the server rejects the token (401).
  useEffect(() => {
    window.addEventListener("auth:logout", logout);
    return () => window.removeEventListener("auth:logout", logout);
  }, [logout]);

  const value = useMemo(
    () => ({
      user: session.user,
      token: session.token,
      isAuthenticated: Boolean(session.token),
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
