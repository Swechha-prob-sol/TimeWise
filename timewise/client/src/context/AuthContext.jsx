import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, setUnauthorizedHandler } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    authApi.me().then((r) => setUser(r.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (creds) => setUser((await authApi.login(creds)).user), []);
  const register = useCallback(async (data) => setUser((await authApi.register(data)).user), []);
  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {});
    setUser(null);
  }, []);
  const updateSettings = useCallback(async (patch) => {
    const { user: next } = await authApi.updateSettings(patch);
    setUser(next);
    return next;
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateSettings }),
    [user, loading, login, register, logout, updateSettings],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
