import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi, clearAuth, getToken, setToken } from './api';
import type { AuthUser, Role } from './api';

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<AuthUser | null>;
  hasRole: (...roles: Role[]) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [ready, setReady] = useState(false);

  // Resolve auth in the background without blocking the initial render.
  // The app shows immediately as a guest; user is populated once verified.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (getToken()) {
        try {
          const me = await authApi.me();
          if (!cancelled) setUserState(me.user);
        } catch {
          if (!cancelled) { setUserState(null); setTokenState(null); clearAuth(); }
        }
      }
      if (!cancelled) setReady(true);
    })();
    const onExpired = () => { setUserState(null); setTokenState(null); };
    window.addEventListener('neche-auth-expired', onExpired);
    return () => { cancelled = true; window.removeEventListener('neche-auth-expired', onExpired); };
  }, []);

  const apply = useCallback((t: string, u: AuthUser) => {
    setToken(t); setTokenState(t); setUserState(u);
    return u;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    return apply(res.token, res.user);
  }, [apply]);

  const register = useCallback(async (name: string, email: string, password: string, phone = '') => {
    const res = await authApi.register(name, email, password, phone);
    return apply(res.token, res.user);
  }, [apply]);

  const logout = useCallback(() => {
    clearAuth(); setTokenState(null); setUserState(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getToken()) return null;
    const me = await authApi.me();
    setUserState(me.user);
    return me.user;
  }, []);

  const hasRole = useCallback((...roles: Role[]) => {
    if (!user) return false;
    return user.role === 'super-admin' || roles.includes(user.role);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, token, ready, login, register, logout, refreshUser, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export const roleHome = (role: Role) => (role === 'customer' ? '/dashboard' : `/admin/${role}`);
