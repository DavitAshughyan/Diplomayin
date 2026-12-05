"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  API_BASE_URL,
  ApiError,
  authApi,
  type AuthUser,
  type ForgotPasswordResponse,
  type MessageResponse,
  type TokenResponse,
} from "@/lib/auth-api";

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<TokenResponse>;
  register: (email: string, password: string) => Promise<TokenResponse>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<TokenResponse | null>;
  forgotPassword: (email: string) => Promise<ForgotPasswordResponse>;
  resetPassword: (token: string, newPassword: string) => Promise<MessageResponse>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const accessTokenRef = useRef<string | null>(null);
  const refreshInFlightRef = useRef<Promise<TokenResponse | null> | null>(null);

  const applySession = useCallback((session: TokenResponse | null) => {
    const nextToken = session?.access_token ?? null;
    accessTokenRef.current = nextToken;
    setAccessToken(nextToken);
    setUser(session?.user ?? null);
  }, []);

  const refreshSession = useCallback(async (): Promise<TokenResponse | null> => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const promise = (async () => {
      try {
        const session = await authApi.refresh();
        applySession(session);
        return session;
      } catch {
        applySession(null);
        return null;
      } finally {
        refreshInFlightRef.current = null;
      }
    })();

    refreshInFlightRef.current = promise;
    return promise;
  }, [applySession]);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshSession();
      if (active) {
        setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await authApi.login(email, password);
      applySession(session);
      return session;
    },
    [applySession],
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const session = await authApi.register(email, password);
      applySession(session);
      return session;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      applySession(null);
    }
  }, [applySession]);

  const forgotPassword = useCallback((email: string) => {
    return authApi.forgotPassword(email);
  }, []);

  const resetPassword = useCallback((token: string, newPassword: string) => {
    return authApi.resetPassword(token, newPassword);
  }, []);

  const authFetch = useCallback(
    async (path: string, init: RequestInit = {}): Promise<Response> => {
      const execute = (token: string | null) => {
        const headers = new Headers(init.headers);
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        return fetch(`${API_BASE_URL}${path}`, {
          ...init,
          headers,
          credentials: "include",
        });
      };

      let res = await execute(accessTokenRef.current);
      if (res.status === 401) {
        const refreshed = await refreshSession();
        if (refreshed?.access_token) {
          res = await execute(refreshed.access_token);
        }
      }
      return res;
    },
    [refreshSession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        login,
        register,
        logout,
        refreshSession,
        forgotPassword,
        resetPassword,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

export { ApiError };
