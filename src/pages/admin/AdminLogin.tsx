import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/button";
import { signInWithPassword } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useAuthDiagnostic } from "@/hooks/useAuthDiagnostic";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { ErrorState } from "@/components/shared/AsyncStates";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
type LoginInput = z.infer<typeof loginSchema>;

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

/**
 * There is no self-registration screen anywhere in this app on purpose
 * (see docs/SECURITY.md #80). Admin accounts are provisioned directly in
 * the Supabase dashboard or via the CLI, then given `profiles.role = 'admin'`
 * through a migration/seed — never through a public form.
 */
export default function AdminLogin() {
  usePageMetadata({
    title: "Admin Sign In | Geoffrey Akoo",
    description: "Sign in to the portfolio admin workspace.",
    path: "/admin/login",
    noindex: true,
  });

  const navigate = useNavigate();
  const { isAuthenticated, isLoading, profile, error: authError, isAvailable } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number>(0);
  const diagnostic = useAuthDiagnostic(!isAvailable || Boolean(authError));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  if (!isLoading && isAuthenticated && (profile?.role === "admin" || profile?.role === "editor")) {
    return <Navigate to="/admin" replace />;
  }

  // Only block the form when Supabase itself is not configured. A failed
  // session/profile check must not hide the form: signing in again fixes it.
  if (!isAvailable) {
    return (
      <Container className="flex min-h-screen items-center justify-center py-16">
        <div className="w-full max-w-lg">
          <h1 className="text-heading-md mb-4 text-slate-50">Admin sign-in unavailable</h1>
          <ErrorState message="We can’t verify admin access right now. Please try again later." />
          {diagnostic ? <p className="mt-3 text-xs text-slate-400">Diagnostic: {diagnostic}</p> : null}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Try again
          </button>
        </div>
      </Container>
    );
  }

  async function onSubmit(values: LoginInput) {
    setFormError(null);
    const now = Date.now();
    if (now < lockedUntil) {
      const remaining = Math.ceil((lockedUntil - now) / 1000);
      setFormError(`Too many failed attempts. Try again in ${remaining}s.`);
      return;
    }

    try {
      const data = await signInWithPassword(values.email, values.password);
      void supabase.from("audit_logs").insert({
        actor_id: data.user?.id ?? null,
        action: "admin_login_success",
        entity: "auth",
        metadata: { user_agent: navigator.userAgent.slice(0, 120) },
      });
      setFailedAttempts(0);
      navigate("/admin", { replace: true });
    } catch (error) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= MAX_ATTEMPTS) {
        setLockedUntil(Date.now() + LOCKOUT_MS);
        setFormError("Too many failed sign-in attempts. Please wait 60 seconds before trying again.");
      } else {
        setFormError("Sign-in could not be completed. Check your details and try again.");
      }
      if (import.meta.env.DEV) {
        const details = error && typeof error === "object"
          ? error as { name?: unknown; message?: unknown; code?: unknown; status?: unknown }
          : { message: String(error) };
        console.error("[Admin login] sign-in failed", {
          name: details.name,
          message: details.message,
          code: details.code,
          status: details.status,
        });
      }
    }
  }

  return (
    <Container className="flex min-h-screen items-center justify-center py-16">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="surface-card w-full max-w-sm space-y-5 p-6">
        <div>
          <p className="text-meta mb-1 text-sky-400">Admin</p>
          <h1 className="text-heading-md text-slate-50">Sign in</h1>
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm text-slate-100">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none focus-visible:border-sky-400"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email ? <p role="alert" className="mt-1 text-sm text-red-400">{errors.email.message}</p> : null}
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm text-slate-100">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none focus-visible:border-sky-400"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password ? <p role="alert" className="mt-1 text-sm text-red-400">{errors.password.message}</p> : null}
        </div>

        {authError ? (
          <p role="status" className="text-sm text-amber-300">
            We couldn’t verify your saved session. Sign in again to continue.
            {diagnostic ? ` (Diagnostic: ${diagnostic})` : ""}
          </p>
        ) : null}

        {formError ? <p role="alert" className="text-sm text-red-400">{formError}</p> : null}

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Container>
  );
}
