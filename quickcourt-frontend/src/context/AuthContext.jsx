import { createContext, useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session from HttpOnly JSESSIONID cookie on page reload
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const me = await apiRequest("/auth/me");
        if (active) setUser(me);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: credentials,
    });
    setUser(result);
    return result;
  }

  async function register(payload) {
    return apiRequest("/auth/register", {
      method: "POST",
      body: payload,
    });
  }

  async function logout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}
