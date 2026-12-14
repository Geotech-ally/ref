import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import type { ContactMessage, MessageStatus } from "@/types/database";

const STATUS_FILTERS: { value: "all" | MessageStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
  { value: "archived", label: "Archived" },
];

export default function AdminMessages() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | MessageStatus>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { data: messages = [], isLoading, isError } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: MessageStatus }) => {
      const { error } = await supabase
        .from("contact_messages")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-messages"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-unread-messages-count"] });
    },
  });

  const deleteMessage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contact_messages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-messages"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-unread-messages-count"] });
    },
  });

  const filtered = filter === "all" ? messages : messages.filter((m) => m.status === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">Inbox</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Messages</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === item.value
                  ? "border-sky-400 bg-sky-500/10 text-sky-300"
                  : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load contact messages." /> : null}
        {!isLoading && !isError && filtered.length === 0 ? (
          <EmptyState title="No messages in this view." description="Incoming contact form submissions appear here." />
        ) : null}

        <div className="space-y-4">
          {filtered.map((msg: ContactMessage) => (
            <article key={msg.id} className={msg.status === "new" ? "surface-card-security p-5" : "surface-card p-5"}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    {msg.name} <span className="font-mono text-xs text-slate-400">({msg.email})</span>
                  </p>
                  {msg.subject ? <p className="mt-1 text-sm text-slate-200">{msg.subject}</p> : null}
                  <p className="mt-1 font-mono text-xs text-slate-400">
                    {new Date(msg.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Status for message from ${msg.name}`}
                    value={msg.status}
                    onChange={(e) => updateStatus.mutate({ id: msg.id, status: e.target.value as MessageStatus })}
                    className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus-visible:border-sky-400"
                  >
                    <option value="new">New</option>
                    <option value="read">Read</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>

                  {msg.status !== "archived" ? (
                    <button
                      type="button"
                      onClick={() => updateStatus.mutate({ id: msg.id, status: "archived" })}
                      className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-sky-400"
                    >
                      Archive
                    </button>
                  ) : null}

                  {confirmDeleteId === msg.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => deleteMessage.mutate(msg.id)}
                        className="rounded-md border border-red-500/60 bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-400"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-400"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(msg.id)}
                      className="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-400 hover:border-red-500/60 hover:text-red-400"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-4 whitespace-pre-wrap text-sm text-slate-300">{msg.message}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
