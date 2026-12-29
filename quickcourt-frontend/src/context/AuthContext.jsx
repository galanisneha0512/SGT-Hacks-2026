import { createContext, useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';

export const AuthContext = createContext(null);

const AUTH_SYNC_KEY = 'qc_auth_sync';

function broadcastAuthChange() {
  try {
    localStorage.setItem(AUTH_SYNC_KEY, String(Date.now()));
  } catch {
    // ignore storage restrictions
  }
  window.dispatchEvent(new Event('qc:auth-changed'));
  window.dispatchEvent(new Event('qc:notifications'));
  window.dispatchEvent(new Event('qc:bookings'));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const syncSession = useCallback(async () => {
    try {
      const me = await apiRequest('/auth/me');
      setUser((prev) => {
        if (prev?.userId !== me?.userId || prev?.email !== me?.email || prev?.role !== me?.role) {
          window.dispatchEvent(new Event('qc:notifications'));
          window.dispatchEvent(new Event('qc:bookings'));
          return me;
        }
        return prev;
      });
    } catch {
      setUser((prev) => {
        if (prev !== null) {
          window.dispatchEvent(new Event('qc:notifications'));
          window.dispatchEvent(new Event('qc:bookings'));
        }
        return null;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Restore session on initial mount
  useEffect(() => {
    syncSession();
  }, [syncSession]);

  // Keep multiple browser tabs in sync when JSESSIONID cookie changes in another tab
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === AUTH_SYNC_KEY) syncSession();
    };
    const onFocus = () => {
      syncSession();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
    };
  }, [syncSession]);

  async function login(credentials) {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    setUser(result);
    broadcastAuthChange();
    return result;
  }

  async function register(payload) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: payload,
    });
  }

  async function logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      broadcastAuthChange();
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser, syncSession }}>
      {children}
    </AuthContext.Provider>
  );
}
