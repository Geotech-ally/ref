import { useEffect, useState } from "react";
import { clearLocalSession, getCurrentProfile, getCurrentSession, onAuthStateChange } from "@/lib/auth";
import { AuthFailure, classifyAuthError, type AuthFailureCode } from "@/lib/authErrors";
import { SUPABASE_CLIENT_INITIALIZED, getSupabaseConfigurationStatus } from "@/lib/supabase";
import type { Profile } from "@/types/database";

export interface AuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  profile: Profile | null;
  error: Error | null;
  /** Machine-readable reason for `error` (safe to display). */
  errorCode: AuthFailureCode | null;
  isAvailable: boolean;
}

function configFailureCode(): AuthFailureCode {
  const status = getSupabaseConfigurationStatus();
  if (!status.supabaseUrlConfigured || !status.supabaseKeyConfigured) return "config-missing";
  if (!status.supabaseUrlValid) return "config-invalid";
  return "client-init-failed";
}

function unavailableState(): AuthState {
  const code = configFailureCode();
  return {
    isLoading: false,
    isAuthenticated: false,
    profile: null,
    error: new AuthFailure(code, "Supabase authentication is unavailable."),
    errorCode: code,
    isAvailable: false,
  };
}

const loadingState: AuthState = {
  isLoading: true,
  isAuthenticated: false,
  profile: null,
  error: null,
  errorCode: null,
  isAvailable: true,
};

const signedOutState: AuthState = { ...loadingState, isLoading: false };

/**
 * Production-safe failure log. It records only the classified code, HTTP
 * status, upstream error code and a redacted message — never tokens or keys —
 * so a failure is identifiable from the browser console on the live site.
 */
function logAuthFailure(stage: string, failure: AuthFailure) {
  console.error(`[Admin auth] ${stage} failed`, {
    code: failure.code,
    status: failure.status,
    upstreamCode: failure.upstreamCode,
    message: failure.message,
  });
}

/**
 * Restores the stored session (waiting for supabase-js to finish restoring or
 * refreshing it), verifies it with Supabase Auth, then loads the profile.
 * Nothing is decided about admin access until every step has finished.
 */
async function resolveAuthState(): Promise<AuthState> {
  try {
    const session = await getCurrentSession();
    if (!session) return signedOutState;

    const profile = await getCurrentProfile();
    return { isLoading: false, isAuthenticated: true, profile, error: null, errorCode: null, isAvailable: true };
  } catch (error) {
    const failure = classifyAuthError(error, "session");
    logAuthFailure("session/profile check", failure);

    if (failure.code === "session-invalid") {
      // Expired, revoked or deleted-user sessions are not an outage: drop the
      // stale session and treat the visitor as signed out.
      await clearLocalSession();
      return signedOutState;
    }
    return {
      isLoading: false,
      isAuthenticated: false,
      profile: null,
      error: failure,
      errorCode: failure.code,
      isAvailable: true,
    };
  }
}

/** UI-only admin session state; Supabase RLS remains the authorization boundary. */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(() => (SUPABASE_CLIENT_INITIALIZED ? loadingState : unavailableState()));

  useEffect(() => {
    if (!SUPABASE_CLIENT_INITIALIZED) {
      setState(unavailableState());
      return;
    }

    let mounted = true;
    let latestRun = 0;

    // Only the most recently started check may update state, so an older,
    // slower check can never overwrite a newer result.
    const refresh = async () => {
      const run = ++latestRun;
      const next = await resolveAuthState();
      if (mounted && run === latestRun) setState(next);
    };

    let unsubscribe: () => void = () => {};
    try {
      unsubscribe = onAuthStateChange((_isAuthenticated, event) => {
        // The explicit restore below handles INITIAL_SESSION.
        if (event === "INITIAL_SESSION") return;
        if (event === "SIGNED_OUT") {
          latestRun++;
          if (mounted) setState(signedOutState);
          return;
        }
        // Do not call Supabase from inside the auth callback; defer it.
        setTimeout(() => {
          void refresh();
        }, 0);
      });
    } catch (error) {
      const failure = classifyAuthError(error, "session");
      logAuthFailure("auth listener initialization", failure);
      setState({ ...signedOutState, error: failure, errorCode: failure.code });
      return;
    }

    void refresh();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return state;
}
