import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/notesApi';
import logger from '../utils/logger';

const AuthContext = createContext(null);

const TOKEN_KEY = 'notes_auth_token';
const USER_KEY = 'notes_auth_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(token));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function validateToken() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const profile = await authApi.getMe();
        if (active && profile?.user) {
          setUser(profile.user);
          localStorage.setItem(USER_KEY, JSON.stringify(profile.user));
        }
      } catch (err) {
        logger.warn('Stored session invalid, clearing local auth state', { reason: err.message });
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }
    validateToken();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = useCallback(
    async (credentials) => {
      const result = await authApi.login(credentials);
      persistSession(result.token, result.user);
      logger.info('User authenticated via login', { userId: result.user.id });
      return result.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const result = await authApi.register(payload);
      persistSession(result.token, result.user);
      logger.info('User registered and authenticated', { userId: result.user.id });
      return result.user;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await authApi.logout();
      }
    } catch (err) {
      logger.warn('Logout audit call failed', { message: err.message });
    } finally {
      clearSession();
      logger.info('User logged out');
    }
  }, [token, clearSession]);

  const refreshUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
