import type { CefrLevel, GuestStateV1 } from "@/lib/guest-storage";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000")
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");

export type InterfaceLang = "en" | "hy" | "ru";
export type SuggestionTrack = "writing" | "speaking";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: AuthUser;
}

export interface ForgotPasswordResponse {
  message: string;
  reset_token?: string | null;
}

export interface MessageResponse {
  message: string;
}

export interface GuestMigrationResponse {
  migrated: boolean;
  preferences_updated: boolean;
  lessons_merged: number;
  tests_merged: number;
  bookmarks_merged: number;
  current_level: string;
  card_layout_order: string[];
}

export interface UserPreferences {
  user_id: string;
  email: string;
  display_name: string | null;
  interface_lang: InterfaceLang;
  current_level: CefrLevel;
  target_level: CefrLevel;
  interests: string[];
  card_layout_order: string[];
}

export interface UserPreferencesUpdatePayload {
  display_name?: string | null;
  interface_lang?: InterfaceLang;
  current_level?: CefrLevel;
  target_level?: CefrLevel;
  interests?: string[];
  card_layout_order?: string[];
}

export interface TopicSuggestionItem {
  id: string;
  interest: string;
  level: CefrLevel;
  title: string;
  prompt: string;
}

export interface TopicSuggestionsResponse {
  track: SuggestionTrack;
  effective_level: CefrLevel;
  display_name: string | null;
  interests: string[];
  personalized: boolean;
  suggestions: TopicSuggestionItem[];
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      return data.detail.map((item: { msg?: string }) => item.msg ?? "Validation error").join(", ");
    }
  } catch {
    // Ignore JSON parse errors on non-JSON responses
  }
  return res.statusText || "Request failed";
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    throw new ApiError(res.status, await parseErrorDetail(res));
  }

  return res.json() as Promise<T>;
}

export const authApi = {
  register(email: string, password: string): Promise<TokenResponse> {
    return requestJson<TokenResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string): Promise<TokenResponse> {
    return requestJson<TokenResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  refresh(): Promise<TokenResponse> {
    return requestJson<TokenResponse>("/api/v1/auth/refresh", {
      method: "POST",
    });
  },

  logout(): Promise<MessageResponse> {
    return requestJson<MessageResponse>("/api/v1/auth/logout", {
      method: "POST",
    });
  },

  forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    return requestJson<ForgotPasswordResponse>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(token: string, new_password: string): Promise<MessageResponse> {
    return requestJson<MessageResponse>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, new_password }),
    });
  },

  me(accessToken: string): Promise<AuthUser> {
    return requestJson<AuthUser>("/api/v1/auth/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  },

  migrateGuest(accessToken: string, payload: GuestStateV1): Promise<GuestMigrationResponse> {
    return requestJson<GuestMigrationResponse>("/api/v1/auth/migrate-guest", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  },

  getPreferences(accessToken: string): Promise<UserPreferences> {
    return requestJson<UserPreferences>("/api/v1/users/me/preferences", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  },

  updatePreferences(
    accessToken: string,
    payload: UserPreferencesUpdatePayload,
  ): Promise<UserPreferences> {
    return requestJson<UserPreferences>("/api/v1/users/me/preferences", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });
  },

  getTopicSuggestions(
    accessToken: string,
    track: SuggestionTrack,
  ): Promise<TopicSuggestionsResponse> {
    return requestJson<TopicSuggestionsResponse>(
      `/api/v1/users/me/topic-suggestions?track=${encodeURIComponent(track)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  },
};
