import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { extractApiErrorMessage } from '@/lib/api';
import { queryClient } from '@/lib/queryClient';
import { authService, LoginPayload, RegisterPayload } from '@/services/auth.service';
import { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearSession: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, []);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload) => {
    try {
      const loggedInUser = await authService.login(payload);
      setUser(loggedInUser);
      await queryClient.invalidateQueries();
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Failed to sign in'));
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const registeredUser = await authService.register(payload);
      setUser(registeredUser);
      await queryClient.invalidateQueries();
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Failed to create account'));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}