import { useEffect, useState } from "react";
import { diagnoseSupabaseConnection, type SupabaseConnectionStatus } from "@/lib/supabase";

/**
 * Runs the existing read-only Supabase connection check once while `enabled`
 * is true and returns only a short status code (for example "missing-config").
 * It never exposes keys, URLs or raw error messages, so it is safe to show on
 * the public admin sign-in page.
 */
export function useAuthDiagnostic(enabled: boolean): SupabaseConnectionStatus | null {
  const [status, setStatus] = useState<SupabaseConnectionStatus | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    diagnoseSupabaseConnection()
      .then((result) => {
        if (active) setStatus(result.status);
      })
      .catch(() => {
        if (active) setStatus("database-query-failed");
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return enabled ? status : null;
}
