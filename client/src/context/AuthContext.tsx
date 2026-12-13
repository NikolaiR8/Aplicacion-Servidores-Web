import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../api/courseHubApi';
import { ApiError, configureHttpClient } from '../api/httpClient';
import type { User, UserRole } from '../types/api';

const SESSION_STORAGE_KEY = 'coursehub_session';

interface StoredSession {
  accessToken: string;
  user: User;
}

interface AuthContextValue {
  token: string | null;
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<User>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (typeof parsed.accessToken === 'string' && parsed.user?.email && parsed.user?.role) {
      return {
        accessToken: parsed.accessToken,
        user: parsed.user,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignorar errores de almacenamiento en entornos restringidos
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const initialSession = useMemo(() => readStoredSession(), []);
  const [token, setToken] = useState<string | null>(
    initialSession?.accessToken ?? null,
  );
  const [user, setUser] = useState<User | null>(initialSession?.user ?? null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(initialSession));
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const logout = useCallback(() => {
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    writeStoredSession(null);
  }, []);

  useEffect(() => {
    configureHttpClient({
      getToken: () => tokenRef.current,
      onUnauthorized: () => {
        logout();
        setSessionNotice(
          'Tu sesión expiró o el token no es válido (401). Inicia sesión nuevamente.',
        );
      },
    });
  }, [logout]);

  useEffect(() => {
    if (!initialSession?.accessToken) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    authApi
      .me(initialSession.accessToken)
      .then((profile) => {
        if (cancelled) return;
        setUser(profile);
        writeStoredSession({
          accessToken: initialSession.accessToken,
          user: profile,
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.statusCode === 401) {
          logout();
          setSessionNotice(
            'La sesión guardada caducó (401). Por favor vuelve a iniciar sesión.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialSession, logout]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    tokenRef.current = response.accessToken;
    setToken(response.accessToken);
    setUser(response.user);
    setSessionNotice(null);
    writeStoredSession({
      accessToken: response.accessToken,
      user: response.user,
    });
    return response.user;
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    return await authApi.register({ email, password });
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await authApi.me();
    setUser(profile);
    if (tokenRef.current) {
      writeStoredSession({
        accessToken: tokenRef.current,
        user: profile,
      });
    }
    return profile;
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const hasRole = useCallback(
    (...roles: UserRole[]) => Boolean(user && roles.includes(user.role)),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(token && user),
      isLoading,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      hasRole,
    }),
    [
      token,
      user,
      isLoading,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      hasRole,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return context;
}
