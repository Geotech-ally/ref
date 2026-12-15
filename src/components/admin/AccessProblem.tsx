import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/components/shared/AsyncStates";
import { AUTH_FAILURE_HELP, type AuthFailureCode } from "@/lib/authErrors";

const buttonClass =
  "rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400";

interface AccessProblemProps {
  title: string;
  code: AuthFailureCode;
  onRetry?: () => void;
  onSignOut?: () => void;
}

/** Shared admin error screen: states what failed, using a safe diagnostic code. */
export function AccessProblem({ title, code, onRetry, onSignOut }: AccessProblemProps) {
  return (
    <Container className="flex min-h-screen items-center justify-center py-16">
      <div className="w-full max-w-lg">
        <h1 className="text-heading-md mb-4 text-slate-50">{title}</h1>
        <ErrorState message={AUTH_FAILURE_HELP[code] ?? AUTH_FAILURE_HELP.unknown} />
        <p className="mt-3 text-xs text-slate-400">Diagnostic: {code}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {onRetry ? (
            <button type="button" onClick={onRetry} className={buttonClass}>
              Try again
            </button>
          ) : null}
          {onSignOut ? (
            <button type="button" onClick={onSignOut} className={buttonClass}>
              Sign out and start over
            </button>
          ) : null}
        </div>
      </div>
    </Container>
  );
}
