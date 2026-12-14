import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert, Eye, BookOpen, FileDown, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { ErrorState } from "@/components/shared/AsyncStates";
import { LinkButton } from "@/components/ui/link-button";
import type { AuditLog, ContactMessage } from "@/types/database";

async function fetchOverview() {
  const [
    projectViewsRes,
    blogReadsRes,
    resumeDownloadsRes,
    messagesUnreadRes,
    messagesTotalRes,
    recentMessagesRes,
    auditLogsRes,
  ] = await Promise.all([
    supabase.from("analytics_events").select("*", { count: "exact", head: true }).eq("event_name", "project_view"),
    supabase.from("analytics_events").select("*", { count: "exact", head: true }).eq("event_name", "blog_view"),
    supabase.from("analytics_events").select("*", { count: "exact", head: true }).eq("event_name", "resume_download"),
    supabase.from("contact_messages").select("*", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("contact_messages").select("*", { count: "exact", head: true }),
    supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(5),
    supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(8),
  ]);

  if (messagesUnreadRes.error) throw messagesUnreadRes.error;

  return {
    projectViews: projectViewsRes.count ?? 0,
    blogReads: blogReadsRes.count ?? 0,
    resumeDownloads: resumeDownloadsRes.count ?? 0,
    messagesUnread: messagesUnreadRes.count ?? 0,
    messagesTotal: messagesTotalRes.count ?? 0,
    recentMessages: (recentMessagesRes.data ?? []) as ContactMessage[],
    auditLogs: (auditLogsRes.data ?? []) as AuditLog[],
  };
}

export default function AdminDashboard() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [availabilityOverride, setAvailabilityOverride] = useState<boolean | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: fetchOverview,
  });

  const isAvailable = availabilityOverride ?? profile?.is_available ?? true;

  const toggleAvailability = useMutation({
    mutationFn: async (next: boolean) => {
      if (!profile?.id) throw new Error("Profile not loaded.");
      const { error } = await supabase
        .from("profiles")
        .update({ is_available: next })
        .eq("id", profile.id);
      if (error) throw error;
      return next;
    },
    onMutate: (next) => {
      setAvailabilityOverride(next);
    },
    onError: () => {
      setAvailabilityOverride(null);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  if (isPending) {
    return (
      <div>
        <h1 className="text-heading-lg text-slate-50">Overview</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Loading dashboard counts">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-slate-800 bg-slate-900" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div>
        <h1 className="text-heading-lg text-slate-50">Overview</h1>
        <div className="mt-8">
          <ErrorState message="Dashboard counts could not be loaded. Check your access or try again." />
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:border-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: "Project views",
      value: data.projectViews,
      sub: "Tracked case study views",
      to: "/admin/projects",
      icon: Eye,
      security: false,
    },
    {
      label: "Blog reads",
      value: data.blogReads,
      sub: "Tracked article views",
      to: "/admin/blog",
      icon: BookOpen,
      security: false,
    },
    {
      label: "Resume downloads",
      value: data.resumeDownloads,
      sub: "PDF download events",
      to: "/admin/profile",
      icon: FileDown,
      security: false,
    },
    {
      label: "Unread inquiries",
      value: data.messagesUnread,
      sub: `${data.messagesTotal} total messages`,
      to: "/admin/messages",
      icon: Mail,
      security: data.messagesUnread > 0,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">Workspace</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Overview &amp; Analytics</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={isAvailable}
            disabled={toggleAvailability.isPending}
            onClick={() => toggleAvailability.mutate(!isAvailable)}
            className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
              isAvailable
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/35 bg-amber-500/10 text-amber-300"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isAvailable ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`} />
            {isAvailable ? "Available for projects & security audits" : "Currently booked"}
          </button>

          <LinkButton to="/admin/projects" size="sm">Manage Projects</LinkButton>
          <LinkButton to="/admin/blog" variant="secondary" size="sm">Manage Blog</LinkButton>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className={c.security ? "surface-card-security p-6" : "surface-card p-6"}
            >
              <div className="flex items-center justify-between">
                <p className="text-meta">{c.label}</p>
                <Icon size={16} className={c.security ? "text-emerald-400" : "text-sky-400"} aria-hidden="true" />
              </div>
              <p className="text-heading-lg mt-2 text-slate-50">{c.value}</p>
              <p className="mt-1 text-xs text-slate-400">{c.sub}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface-card p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-meta">Inbox</p>
              <h2 className="text-heading-md mt-1 text-slate-50">Recent inquiries</h2>
            </div>
            <Link to="/admin/messages" className="text-sm text-sky-400 hover:underline">
              Open inbox →
            </Link>
          </div>

          {data.recentMessages.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No contact messages yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-800">
              {data.recentMessages.map((msg) => (
                <li key={msg.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-100">
                      {msg.name} <span className="font-mono text-xs text-slate-400">({msg.email})</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {msg.subject ?? msg.message.slice(0, 70)}
                    </p>
                  </div>
                  <span className={msg.status === "new" ? "tech-badge-security" : "tech-badge"}>
                    {msg.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface-card-security p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-meta text-emerald-400">Security</p>
              <h2 className="text-heading-md mt-1 text-slate-50">Security Audit Log</h2>
            </div>
            <ShieldAlert size={18} className="text-emerald-400" aria-hidden="true" />
          </div>

          {data.auditLogs.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No recent security events logged. Admin logins, failed attempts, and blocked submissions appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-800">
              {data.auditLogs.map((log) => (
                <li key={log.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-mono text-xs font-medium text-slate-100">{log.action}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {log.entity} · {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span className={/fail|block|rate_limit/i.test(log.action) ? "tech-badge" : "tech-badge-security"}>
                    {log.entity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
