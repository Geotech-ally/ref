import { useState } from "react";
import { Navigate, Outlet, NavLink, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Menu, X, LogOut, ExternalLink } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAuthDiagnostic } from "@/hooks/useAuthDiagnostic";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { clearLocalSession, signOut } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Container } from "@/components/layout/Container";
import { ErrorState } from "@/components/shared/AsyncStates";
import { cn } from "@/lib/utils";

const ADMIN_LINKS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/projects", label: "Projects", end: false },
  { to: "/admin/blog", label: "Blog", end: false },
  { to: "/admin/security-lab", label: "Security Lab", end: false },
  { to: "/admin/messages", label: "Messages", end: false, showUnread: true },
  { to: "/admin/skills", label: "Skills & Stack", end: false },
  { to: "/admin/experience", label: "Experience", end: false },
  { to: "/admin/certifications", label: "Certifications", end: false },
  { to: "/admin/profile", label: "SEO & Site Settings", end: false },
];

/**
 * Frontend route protection here is for UX only (hide the shell, redirect
 * unauthenticated visitors) — see docs/SECURITY.md. It is not the
 * authorization boundary. Every admin query still goes through Supabase
 * RLS, which independently re-checks profiles.role = 'admin' server-side.
 */
export function AdminLayout() {
  const { isLoading, isAuthenticated, profile, error: authError, isAvailable } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const diagnostic = useAuthDiagnostic(!isLoading && (!isAvailable || Boolean(authError)));

  usePageMetadata({
    title: "Admin | Geoffrey Akoo",
    description: "Portfolio administration workspace.",
    path: "/admin",
    noindex: true,
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["admin-unread-messages-count"],
    enabled: isAuthenticated && (profile?.role === "admin" || profile?.role === "editor"),
    queryFn: async () => {
      const { count, error } = await supabase
        .from("contact_messages")
        .select("*", { count: "exact", head: true })
        .eq("status", "new");
      if (error) return 0;
      return count ?? 0;
    },
  });

  async function handleSignOut() {
    try {
      await signOut();
      navigate("/admin/login", { replace: true });
    } catch (error: unknown) {
      if (import.meta.env.DEV) console.error("Admin sign-out failed", error);
    }
  }

  if (isLoading) return <p className="p-8 text-sm text-slate-400" role="status">Checking admin session…</p>;
  if (!isAvailable || authError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-16">
        <h1 className="text-heading-md mb-4 text-slate-50">Admin access unavailable</h1>
        <ErrorState message="We can’t verify admin access right now. Please try again later." />
        {diagnostic ? <p className="mt-3 text-xs text-slate-400">Diagnostic: {diagnostic}</p> : null}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => {
              void clearLocalSession().then(() => navigate("/admin/login", { replace: true }));
            }}
            className="rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Sign out and start over
          </button>
        </div>
      </main>
    );
  }
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#090D16] text-slate-50 md:flex-row">
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-5 py-3.5 md:hidden">
        <span className="text-meta text-slate-100">Admin Workspace</span>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          aria-expanded={mobileOpen}
          className="rounded-md border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      {mobileOpen ? (
        <div className="border-b border-slate-800 bg-slate-900 px-5 py-4 md:hidden">
          <nav className="space-y-1" aria-label="Admin mobile navigation">
            {ADMIN_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-between rounded-md px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white",
                    isActive && "bg-slate-800 font-medium text-sky-300"
                  )
                }
              >
                <span>{link.label}</span>
                {link.showUnread && unreadCount > 0 ? (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-xs text-emerald-300">
                    {unreadCount}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-4">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline">
              Live site <ExternalLink size={12} />
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </div>
      ) : null}

      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-800 bg-[#060910] p-6 md:flex">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <p className="text-meta text-sky-400">Admin CMS</p>
            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
              {profile.role}
            </span>
          </div>
          <nav className="space-y-1" aria-label="Admin navigation">
            {ADMIN_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center justify-between rounded-md px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-slate-900 hover:text-slate-100",
                    isActive && "bg-slate-900 font-medium text-sky-300"
                  )
                }
              >
                <span>{link.label}</span>
                {link.showUnread && unreadCount > 0 ? (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-xs text-emerald-300">
                    {unreadCount}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-3 border-t border-slate-800 pt-5">
          <div className="text-xs text-slate-400">
            <p className="truncate font-medium text-slate-200">{profile.full_name}</p>
            <p className="truncate text-slate-500">{profile.email}</p>
          </div>
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline">
              Live site <ExternalLink size={12} />
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1">
        <Container className="py-10">
          <Outlet />
        </Container>
      </main>
    </div>
  );
}
