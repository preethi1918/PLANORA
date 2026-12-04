import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler, tokenStorage } from '../services/api.js';
import { authService } from '../services/authService.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStorage.getToken());
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getToken()));

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const storedToken = tokenStorage.getToken();
    if (!storedToken) {
      setLoading(false);
      return undefined;
    }

    authService
      .getCurrentUser()
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        setToken(storedToken);
      })
      .catch(() => {
        if (!active) return;
        clearSession();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setToken(data?.token || null);
    setUser(data?.user || null);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    setToken(data?.token || null);
    setUser(data?.user || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!tokenStorage.getToken()) return null;
    const profile = await authService.getCurrentUser();
    setUser(profile);
    return profile;
  }, []);

  const isAuthenticated = Boolean(token && user);
  const isAdmin = Boolean(
    user && (user.role === 'ADMIN' || (Array.isArray(user.roles) && user.roles.includes('ROLE_ADMIN')))
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated,
      isAdmin,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, token, loading, isAuthenticated, isAdmin, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
