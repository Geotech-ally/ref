import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/database";
import { classifyAuthError } from "@/lib/authErrors";

/**
 * Thin wrapper around Supabase Auth. There is no custom password hashing or
 * JWT signing here on purpose — Supabase Auth issues and verifies the
 * session token, and PostgreSQL RLS (not this file) is what actually
 * enforces who can read or write what. This module exists only to keep
 * auth calls out of UI components.
 */

export async function signInWithPassword(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  } catch (error) {
    throw classifyAuthError(error, "signin");
  }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/**
 * Drops a stored session from this browser even when the network or the
 * Supabase project is unreachable, so a broken saved session can never lock
 * the admin out of the sign-in form.
 */
export async function clearLocalSession() {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // fall through to the manual cleanup below
  }
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("sb-") && key.endsWith("-auth-token")) localStorage.removeItem(key);
    }
  } catch {
    // storage unavailable (private mode, blocked cookies)
  }
}

export async function getCurrentSession() {
  try {
    // getSession() waits for supabase-js to finish restoring (and, if needed,
    // refreshing) the stored session before it resolves.
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  } catch (error) {
    throw classifyAuthError(error, "session");
  }
}

/**
 * Asks Supabase Auth to verify the stored session and returns the user, or
 * null when there is no session. Failures are classified, not swallowed.
 */
export async function getVerifiedUser() {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return data.user;
  } catch (error) {
    const failure = classifyAuthError(error, "user");
    // "Auth session missing" simply means nobody is signed in.
    if ((error as { name?: string } | null)?.name === "AuthSessionMissingError") return null;
    throw failure;
  }
}

/**
 * Looks up the caller's own profile (id = auth.uid()) to read their role.
 * This is a convenience for UI state (e.g. showing/hiding admin nav links)
 * — it must never be treated as the authorization boundary. Every
 * protected table has its own RLS policy that re-checks
 * profiles.role = 'admin' independently of what the client believes.
 *
 * Returns null when nobody is signed in OR the signed-in user has no profile
 * row; throws a classified AuthFailure for every real failure.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getVerifiedUser();
  if (!user) return null;

  const { data, error, status } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw classifyAuthError({ ...error, status }, "profile");
  return data;
}

export function onAuthStateChange(callback: (isAuthenticated: boolean, event: string) => void) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    callback(!!session, event);
  });
  return () => subscription.unsubscribe();
}
