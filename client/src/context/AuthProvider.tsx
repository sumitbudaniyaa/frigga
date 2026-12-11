import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  type AuthUser,
  type LoginPayload,
  type RegisterPayload,
} from '../api/auth';
import {
  clearStoredToken,
  getErrorMessage,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/client';
import { ErrorState, Spinner, useToast } from '../components/ui';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const tokenRef = useRef<string | null>(token);
  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const clearSession = useCallback(() => {
    clearStoredToken();
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setRestoreError(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!tokenRef.current) {
        return;
      }
      clearSession();
      toast.error('Session expired. Please sign in again.');
      navigate('/login', { replace: true });
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearSession, navigate, toast]);

  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      return;
    }

    let cancelled = false;

    fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
          setRestoreError(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          clearSession();
          return;
        }
        setRestoreError(getErrorMessage(err, 'Unable to verify your session.'));
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession, restoreAttempt]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const data = await loginUser(payload);
    setStoredToken(data.token);
    tokenRef.current = data.token;
    setToken(data.token);
    setUser(data.user);
    setRestoreError(null);
    return data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const data = await registerUser(payload);
    setStoredToken(data.token);
    tokenRef.current = data.token;
    setToken(data.token);
    setUser(data.user);
    setRestoreError(null);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout],
  );

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-page"
        role="status"
        aria-live="polite"
      >
        <Spinner size="lg" decorative />
        <p className="text-[13px] text-ink-secondary">Restoring your workspace…</p>
      </div>
    );
  }

  if (restoreError) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-[460px]">
          <ErrorState
            title="Unable to reach server"
            message={restoreError}
            onRetry={() => {
              setRestoreError(null);
              setIsLoading(true);
              setRestoreAttempt((prev) => prev + 1);
            }}
          />
        </div>
      </main>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
