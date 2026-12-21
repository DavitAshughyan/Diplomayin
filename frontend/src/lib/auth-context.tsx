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
  type GuestMigrationResponse,
  type MessageResponse,
  type TokenResponse,
  type UserPreferences,
  type UserPreferencesUpdatePayload,
} from "@/lib/auth-api";
import { clearGuestState, getGuestState, hasGuestProgress } from "@/lib/guest-storage";

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  preferences: UserPreferences | null;
  isLoading: boolean;
  lastMigrationResult: GuestMigrationResponse | null;
  login: (email: string, password: string) => Promise<TokenResponse>;
  register: (email: string, password: string) => Promise<TokenResponse>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<TokenResponse | null>;
  refreshPreferences: () => Promise<UserPreferences | null>;
  updatePreferences: (payload: UserPreferencesUpdatePayload) => Promise<UserPreferences>;
  forgotPassword: (email: string) => Promise<ForgotPasswordResponse>;
  resetPassword: (token: string, newPassword: string) => Promise<MessageResponse>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastMigrationResult, setLastMigrationResult] =
    useState<GuestMigrationResponse | null>(null);

  const accessTokenRef = useRef<string | null>(null);
  const refreshInFlightRef = useRef<Promise<TokenResponse | null> | null>(null);
  const migrationInFlightRef = useRef<Promise<GuestMigrationResponse | null> | null>(null);

  const applySession = useCallback((session: TokenResponse | null) => {
    const nextToken = session?.access_token ?? null;
    accessTokenRef.current = nextToken;
    setAccessToken(nextToken);
    setUser(session?.user ?? null);
    if (!session) {
      setPreferences(null);
    }
  }, []);

  const loadPreferencesWithToken = useCallback(
    async (token: string): Promise<UserPreferences | null> => {
      try {
        const prefs = await authApi.getPreferences(token);
        setPreferences(prefs);
        return prefs;
      } catch {
        return null;
      }
    },
    [],
  );

  const syncGuestStateIfNeeded = useCallback(
    async (token: string): Promise<GuestMigrationResponse | null> => {
      const guestState = getGuestState();
      if (!hasGuestProgress(guestState)) {
        return null;
      }

      if (migrationInFlightRef.current) {
        return migrationInFlightRef.current;
      }

      const promise = (async () => {
        try {
          const result = await authApi.migrateGuest(token, guestState);
          if (result.migrated) {
            clearGuestState();
            setLastMigrationResult(result);
          }
          return result;
        } catch {
          // Keep lewa_guest_state_v1 intact if network fails so nothing is lost
          return null;
        } finally {
          migrationInFlightRef.current = null;
        }
      })();

      migrationInFlightRef.current = promise;
      return promise;
    },
    [],
  );

  const refreshSession = useCallback(async (): Promise<TokenResponse | null> => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const promise = (async () => {
      try {
        const session = await authApi.refresh();
        applySession(session);
        await syncGuestStateIfNeeded(session.access_token);
        await loadPreferencesWithToken(session.access_token);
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
  }, [applySession, loadPreferencesWithToken, syncGuestStateIfNeeded]);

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
      await syncGuestStateIfNeeded(session.access_token);
      await loadPreferencesWithToken(session.access_token);
      return session;
    },
    [applySession, loadPreferencesWithToken, syncGuestStateIfNeeded],
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const session = await authApi.register(email, password);
      applySession(session);
      await syncGuestStateIfNeeded(session.access_token);
      await loadPreferencesWithToken(session.access_token);
      return session;
    },
    [applySession, loadPreferencesWithToken, syncGuestStateIfNeeded],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      applySession(null);
      setLastMigrationResult(null);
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

  const refreshPreferences = useCallback(async (): Promise<UserPreferences | null> => {
    let token = accessTokenRef.current;
    if (!token) {
      const refreshed = await refreshSession();
      token = refreshed?.access_token ?? null;
    }
    if (!token) return null;
    return loadPreferencesWithToken(token);
  }, [loadPreferencesWithToken, refreshSession]);

  const updatePreferences = useCallback(
    async (payload: UserPreferencesUpdatePayload): Promise<UserPreferences> => {
      let token = accessTokenRef.current;
      if (!token) {
        const refreshed = await refreshSession();
        token = refreshed?.access_token ?? null;
      }
      if (!token) {
        throw new ApiError(401, "Authentication required");
      }

      let previousPreferences: UserPreferences | null = null;
      setPreferences((prev) => {
        previousPreferences = prev;
        if (!prev) return prev;
        return {
          ...prev,
          ...(payload.display_name !== undefined ? { display_name: payload.display_name } : {}),
          ...(payload.interface_lang !== undefined
            ? { interface_lang: payload.interface_lang }
            : {}),
          ...(payload.current_level !== undefined ? { current_level: payload.current_level } : {}),
          ...(payload.target_level !== undefined ? { target_level: payload.target_level } : {}),
          ...(payload.interests !== undefined ? { interests: payload.interests } : {}),
          ...(payload.card_layout_order !== undefined
            ? { card_layout_order: payload.card_layout_order }
            : {}),
        };
      });

      try {
        const updated = await authApi.updatePreferences(token, payload);
        setPreferences(updated);
        return updated;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          const refreshed = await refreshSession();
          if (refreshed?.access_token) {
            const retried = await authApi.updatePreferences(refreshed.access_token, payload);
            setPreferences(retried);
            return retried;
          }
        }
        if (previousPreferences) {
          setPreferences(previousPreferences);
        }
        throw err;
      }
    },
    [refreshSession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        preferences,
        isLoading,
        lastMigrationResult,
        login,
        register,
        logout,
        refreshSession,
        refreshPreferences,
        updatePreferences,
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
