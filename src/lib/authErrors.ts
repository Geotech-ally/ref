/**
 * Classifies Supabase Auth / PostgREST failures into a small, stable set of
 * codes so the admin UI can say *what* failed instead of one generic message.
 *
 * Codes and help text are safe to show publicly: they never contain keys,
 * tokens, URLs or raw upstream messages.
 */

export type AuthFailureCode =
  | "config-missing"
  | "config-invalid"
  | "client-init-failed"
  | "api-key-invalid"
  | "network-failure"
  | "session-invalid"
  | "auth-service-error"
  | "profile-table-missing"
  | "profile-permission-denied"
  | "profile-query-failed"
  | "profile-missing"
  | "role-not-authorized"
  | "invalid-credentials"
  | "email-not-confirmed"
  | "rate-limited"
  | "unknown";

export type AuthStage = "session" | "user" | "profile" | "signin";

export class AuthFailure extends Error {
  readonly code: AuthFailureCode;
  readonly status?: number;
  readonly upstreamCode?: string;

  constructor(code: AuthFailureCode, message: string, extra: { status?: number; upstreamCode?: string } = {}) {
    super(message);
    this.name = "AuthFailure";
    this.code = code;
    this.status = extra.status;
    this.upstreamCode = extra.upstreamCode;
  }
}

const SECRET_PATTERN = /(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*|sb_(?:publishable|secret)_[A-Za-z0-9_-]+)/g;

/** Strips anything that looks like a JWT or a Supabase API key and caps the length. */
export function redact(text: string): string {
  return text.replace(SECRET_PATTERN, "[redacted]").slice(0, 300);
}

interface ErrorDetails {
  name?: string;
  message?: string;
  code?: string | number;
  status?: number;
}

const SESSION_CODES = new Set([
  "bad_jwt",
  "session_not_found",
  "session_expired",
  "user_not_found",
  "refresh_token_not_found",
  "refresh_token_already_used",
  "no_authorization",
]);

export function classifyAuthError(error: unknown, stage: AuthStage): AuthFailure {
  if (error instanceof AuthFailure) return error;

  const d = (error && typeof error === "object" ? error : { message: String(error) }) as ErrorDetails;
  const message = redact(String(d.message ?? ""));
  const lower = message.toLowerCase();
  const status = typeof d.status === "number" ? d.status : undefined;
  const upstreamCode = d.code !== undefined ? String(d.code) : undefined;
  const make = (code: AuthFailureCode) => new AuthFailure(code, message || code, { status, upstreamCode });

  if (d.name === "SupabaseConfigurationError") {
    return make(/missing/.test(lower) ? "config-missing" : /initiali[sz]/.test(lower) ? "client-init-failed" : "config-invalid");
  }
  if (/api key|apikey/.test(lower) && (status === 401 || status === 403 || /invalid/.test(lower))) {
    return make("api-key-invalid");
  }
  // supabase-js wraps every 5xx from Auth as AuthRetryableFetchError (with the
  // HTTP status); only a status of 0/none means the request never completed.
  if (d.name === "AuthRetryableFetchError" && status !== undefined && status >= 500) return make("auth-service-error");
  if (
    d.name === "AuthRetryableFetchError" ||
    error instanceof TypeError ||
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/.test(lower)
  ) {
    return make("network-failure");
  }

  if (stage === "signin") {
    if (upstreamCode === "invalid_credentials" || /invalid login credentials/.test(lower)) return make("invalid-credentials");
    if (upstreamCode === "email_not_confirmed") return make("email-not-confirmed");
    if (status === 429 || upstreamCode === "over_request_rate_limit") return make("rate-limited");
    if (status !== undefined && status >= 500) return make("auth-service-error");
    return make("unknown");
  }

  if (stage === "profile") {
    if (upstreamCode === "PGRST205" || upstreamCode === "42P01" || /could not find the table|does not exist/.test(lower)) {
      return make("profile-table-missing");
    }
    if (upstreamCode === "42501" || status === 403 || /permission denied|row-level security/.test(lower)) {
      return make("profile-permission-denied");
    }
    if (status === 401 || upstreamCode?.startsWith("PGRST30") || /jwt/.test(lower)) return make("session-invalid");
    return make("profile-query-failed");
  }

  // stage === "session" | "user" (Supabase Auth)
  if (
    d.name === "AuthSessionMissingError" ||
    d.name === "AuthInvalidJwtError" ||
    (upstreamCode !== undefined && SESSION_CODES.has(upstreamCode)) ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    /invalid refresh token|refresh token not found|jwt/.test(lower)
  ) {
    return make("session-invalid");
  }
  if (status !== undefined && status >= 500) return make("auth-service-error");
  return make("unknown");
}

export const AUTH_FAILURE_HELP: Record<AuthFailureCode, string> = {
  "config-missing": "This build has no Supabase settings. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the hosting environment, then redeploy.",
  "config-invalid": "The Supabase URL in this build is not a valid http(s) address.",
  "client-init-failed": "The Supabase client could not be created from this build's settings.",
  "api-key-invalid": "Supabase rejected this build's publishable key. Check that it belongs to the same project as the URL.",
  "network-failure": "The browser could not reach Supabase. Check the connection and that the Supabase project is not paused.",
  "session-invalid": "The saved sign-in is no longer valid. Sign in again.",
  "auth-service-error": "Supabase Auth returned a server error while checking the account.",
  "profile-table-missing": "The profiles table was not found. The database migrations have not been applied to this project.",
  "profile-permission-denied": "The database refused to read the profile (RLS or table permissions).",
  "profile-query-failed": "The profile lookup failed with a database error.",
  "profile-missing": "You are signed in, but this account has no profile row, so it has no admin role.",
  "role-not-authorized": "This account's role is not allowed to use the admin workspace.",
  "invalid-credentials": "Check your email and password and try again.",
  "email-not-confirmed": "This account's email address has not been confirmed.",
  "rate-limited": "Too many attempts. Wait a minute and try again.",
  unknown: "An unexpected authentication error occurred.",
};
