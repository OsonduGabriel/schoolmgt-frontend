import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authApi } from "../api/auth.js";
import { setUnauthorizedHandler } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });
  const [ready, setReady] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);

  // Whenever the API client sees a 401, force a logout so stale/expired
  // tokens don't leave the UI in a half-authenticated state.
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  function persistSession(data) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
  }

  async function login(credentials) {
    const data = await authApi.login(credentials);
    persistSession(data);
    return data;
  }

  async function register(payload) {
    const data = await authApi.register(payload);
    persistSession(data);
    return data;
  }

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
