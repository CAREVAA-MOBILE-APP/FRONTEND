import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, type User } from '@/api';
import { ApiError, onApiEvent } from '@/api/client';
import { getCached, getToken, setCached, setToken, USER_CACHE } from '@/lib/storage';
import { clearReminders } from '@/lib/notifications';

type AuthState = {
  ready: boolean; // stored session has been read
  user: User | null;
  sessionNote: string | null; // e.g. "Your session has expired"
  login: (identifier: string, password: string) => Promise<User>;
  register: (data: Record<string, unknown>) => Promise<User>;
  adoptSession: (token: string, user: User) => Promise<void>;
  logout: (note?: string) => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
  clearNote: () => void;
};

const Ctx = createContext<AuthState | null>(null);

// the app is for patients; doctors and admins keep using their dashboards on the website
const NOT_PATIENT = 'This app is for patients. Doctors, partners and admins can sign in on www.carevaa.com.';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUserState] = useState<User | null>(null);
  const [sessionNote, setNote] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  useEffect(() => { userRef.current = user; }, [user]);

  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    setCached(USER_CACHE, u);
  }, []);

  const logout = useCallback(async (note?: string) => {
    await setToken(null);
    setUser(null);
    clearReminders().catch(() => {});
    setNote(note ?? null);
  }, [setUser]);

  const adoptSession = useCallback(async (token: string, u: User) => {
    if (u.role && u.role !== 'patient') throw new ApiError(NOT_PATIENT, 403);
    await setToken(token);
    setNote(null);
    setUser(u);
  }, [setUser]);

  const refresh = useCallback(async () => {
    const { user: u } = await api.me();
    if (u.role !== 'patient') return logout(NOT_PATIENT);
    setUser(u);
  }, [logout, setUser]);

  // restore the saved session: show the cached profile at once, then confirm it with the server
  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (token) {
        const cached = await getCached<User>(USER_CACHE);
        if (cached) setUserState(cached);
        setReady(true);
        try { await refresh(); } catch (e) {
          // offline: keep the cached session; 401 is handled by the 'unauthorized' event
          if (!cached && !(e instanceof ApiError && e.offline)) await logout();
        }
      } else setReady(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // any request answered with 401 means the token expired or was revoked
  useEffect(() => onApiEvent((e) => {
    if (e === 'unauthorized' && userRef.current) logout('Your session has expired. Please sign in again.');
  }), [logout]);

  const login = useCallback(async (identifier: string, password: string) => {
    let session;
    try {
      session = await api.login(identifier.trim(), password);
    } catch (e) {
      // the website asks to "choose the Doctor/Admin tab" – in the app those accounts are not supported
      if (e instanceof ApiError && e.status === 403 && /registered as/i.test(e.message)) throw new ApiError(NOT_PATIENT, 403);
      throw e;
    }
    const { token, user: u } = session;
    await adoptSession(token, u);
    return u;
  }, [adoptSession]);

  const register = useCallback(async (data: Record<string, unknown>) => {
    const { token, user: u } = await api.register(data);
    await adoptSession(token, u);
    return u;
  }, [adoptSession]);

  const value = useMemo<AuthState>(() => ({
    ready, user, sessionNote, login, register, adoptSession, logout, refresh,
    setUser: (u: User) => setUser(u), clearNote: () => setNote(null),
  }), [ready, user, sessionNote, login, register, adoptSession, logout, refresh, setUser]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
