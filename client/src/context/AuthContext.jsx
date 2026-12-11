import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/index.js';
import { setUnauthorizedHandler, tokenStore } from '../api/client.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export const homePathFor = (role) =>
  ({ admin: '/admin', doctor: '/doctor', patient: '/patient' })[role] || '/';

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get())); // restoring a session?

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Restore the session after a page refresh
  useEffect(() => {
    if (!tokenStore.get()) return;
    let cancelled = false;
    authApi
      .me()
      .then((res) => !cancelled && setUser(res.user))
      .catch(() => !cancelled && tokenStore.clear())
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  // If the API says our token is no longer valid, log out and tell the user
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      toast.info('Your session has expired. Please log in again.');
    });
  }, [logout, toast]);

  const authenticate = useCallback(async (call, payload) => {
    const res = await call(payload);
    tokenStore.set(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login: (creds) => authenticate(authApi.login, creds),
      register: (data) => authenticate(authApi.register, data),
      logout,
    }),
    [user, loading, authenticate, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
