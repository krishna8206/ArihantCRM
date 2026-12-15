import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContextInstance';
import { getMeRequest, loginRequest, logoutRequest } from '../services/authService';
import { hasPermission } from '../utils/permissionUtils';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = sessionStorage.getItem('arihant_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const profile = await getMeRequest();
      setUser(profile);
    } catch {
      sessionStorage.removeItem('arihant_access_token');
      sessionStorage.removeItem('arihant_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest({ email, password });
    sessionStorage.setItem('arihant_access_token', data.accessToken);
    sessionStorage.setItem('arihant_refresh_token', data.refreshToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = sessionStorage.getItem('arihant_refresh_token');
    try {
      if (refreshToken) await logoutRequest(refreshToken);
    } finally {
      sessionStorage.removeItem('arihant_access_token');
      sessionStorage.removeItem('arihant_refresh_token');
      setUser(null);
    }
  }, []);

  const can = useCallback(
    (moduleName, action) => hasPermission(user, moduleName, action),
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      can,
      refreshProfile: loadSession,
    }),
    [user, loading, login, logout, can, loadSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
