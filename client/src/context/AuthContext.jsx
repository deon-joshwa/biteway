import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import * as authApi from '../services/authApi.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();

  // loggingOut stays true until the post-logout navigation actually lands on
  // '/', so an interim render (user=null, old protected location) cannot trip
  // ProtectedRoute's redirect. The timeout is only a fallback for a navigation
  // that never commits.
  useEffect(() => {
    if (!loggingOut) return undefined;
    if (location.pathname === '/') {
      setLoggingOut(false);
      return undefined;
    }
    const timer = setTimeout(() => setLoggingOut(false), 1000);
    return () => clearTimeout(timer);
  }, [loggingOut, location.pathname]);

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

  // Logout race fix: callers pass onBeforeClear (e.g. navigate('/')) which runs
  // BEFORE setUser(null). Clearing auth state while still on a protected route
  // makes <ProtectedRoute> redirect to /login instead of /. Router navigate is
  // a transition, so the clear can still render first with the old location
  // active — loggingOut guards that interim render (ProtectedRoute shows its
  // loading state instead of redirecting) until the navigation commits.
  const logout = useCallback(async (onBeforeClear) => {
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // The real API requires a live session cookie to log out; an expired
      // absent cookie must not leave the UI stuck signed-in.
    } finally {
      try {
        onBeforeClear?.();
      } catch {
        // Navigation failures must not strand the signed-in UI.
      }
      setUser(null);
      // loggingOut is cleared by the location effect above once '/' commits.
    }
  }, []);

  const applyUser = useCallback((next) => setUser(next), []);

  const value = useMemo(
    () => ({ user, loading, loggingOut, login, register, logout, setUser: applyUser }),
    [user, loading, loggingOut, login, register, logout, applyUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
