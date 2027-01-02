import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../services/authApi.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authApi.me();
        if (!cancelled) setUser(res.user);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (body) => {
    const res = await authApi.login(body);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (body) => {
    const res = await authApi.register(body);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // The real API requires a live session cookie to log out; an expired
      // absent cookie must not leave the UI stuck signed-in.
    } finally {
      setUser(null);
    }
  }, []);

  const applyUser = useCallback((next) => setUser(next), []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser: applyUser }),
    [user, loading, login, register, logout, applyUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
