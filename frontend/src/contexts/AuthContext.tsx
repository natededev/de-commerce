import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { User, LoginCredentials, RegisterCredentials } from '@/types';
import { AuthContext } from './auth-context';
import {
  login as loginService,
  register as registerService,
  validateToken as validateTokenService,
  logout as logoutService,
  fetchCurrentUser,
} from '@/features/auth/services/auth-service';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    validateTokenService()
      .then(user => {
        if (user) setUser(user);
      })
      .catch(err => {
        // Stay logged out when restore fails; details in development only.
        if (import.meta.env.DEV) {
          console.warn('Session restore failed:', err);
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);
    try {
      const { user } = await loginService(credentials);
      setUser(user);
    } catch (err) {
      // Surface the specific reason (wrong password, unconfirmed email, …).
      setError(
        err instanceof Error && err.message ? err.message : 'Login failed'
      );
      if (import.meta.env.DEV) {
        console.error('AuthContext login error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (credentials: RegisterCredentials) => {
    setIsLoading(true);
    setError(null);
    try {
      const { user, token } = await registerService(credentials);

      // If a token is provided the user is immediately authenticated;
      // otherwise email confirmation is required (messaging lives in the
      // auth form hook, which owns user-facing toasts).
      if (token) {
        setUser(user);
      }

      return { user, token };
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Registration failed'
      );
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutService();
    } catch {
      // Don't throw error - user should still be logged out locally
    }
    setUser(null);
    setError(null);
  }, []);

  /**
   * Re-read the authoritative profile from the backend (public.users)
   * and update local state (used after profile updates in Settings).
   */
  const refreshUser = useCallback(async () => {
    try {
      const profile = await fetchCurrentUser();
      setUser(profile);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.warn('Failed to refresh user profile:', err);
      }
    }
  }, []);

  const contextValue = useMemo(
    () => ({
      user,
      isLoading,
      error,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, error, login, register, logout, refreshUser]
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
