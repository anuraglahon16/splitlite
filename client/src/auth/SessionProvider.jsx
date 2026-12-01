import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as client from '../api/client.js';

const TOKEN_KEY = 'splitlite_token';
const NOTICE_KEY = 'splitlite_notice';
export const EXPIRED_NOTICE = 'Your session has expired. Please log in again.';
const SessionContext = createContext(null);

// Message for the login page (e.g. after an expired session). Cleared on the next login attempt.
export const peekNotice = () => sessionStorage.getItem(NOTICE_KEY) || '';
export const clearNotice = () => sessionStorage.removeItem(NOTICE_KEY);

export function SessionProvider({ children }) {
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // Only wait on /auth/me when there is a stored token to check.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) return undefined;
    let cancelled = false;
    client
      .getMe(stored)
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          sessionStorage.setItem(NOTICE_KEY, EXPIRED_NOTICE);
          localStorage.removeItem(TOKEN_KEY);
          setAccessToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveSession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    setAccessToken(data.access_token);
    setUser(data.user);
  }, []);

  const signIn = useCallback(
    async (email, password) => saveSession(await client.login(email, password)),
    [saveSession]
  );

  const signUp = useCallback(
    async (email, password) => saveSession(await client.signup(email, password)),
    [saveSession]
  );

  // signOut() is a normal logout; signOut(EXPIRED_NOTICE) also tells the login page why.
  const signOut = useCallback((notice) => {
    if (typeof notice === 'string') sessionStorage.setItem(NOTICE_KEY, notice);
    localStorage.removeItem(TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      session: accessToken ? { access_token: accessToken, user } : null,
      user,
      accessToken,
      loading,
      signIn,
      signUp,
      signOut,
    }),
    [accessToken, user, loading, signIn, signUp, signOut]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
