import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import { Markdown } from "@/components/shared/Markdown";
import type { ContentStatus, SecurityWriteup, Severity } from "@/types/database";

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const CATEGORIES = ["web", "network", "linux", "ctf", "soc", "tooling", "owasp", "other"];

type WriteupFormState = {
  title: string;
  slug: string;
  summary: string;
  content_markdown: string;
  category: string;
  severity: Severity;
  toolsText: string;
  tagsText: string;
  content_status: ContentStatus;
  published_at: string | null;
};

const EMPTY_FORM: WriteupFormState = {
  title: "",
  slug: "",
  summary: "",
  content_markdown: "",
  category: "web",
  severity: "medium",
  toolsText: "",
  tagsText: "",
  content_status: "draft",
  published_at: null,
};

export default function AdminSecurityLab() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<WriteupFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const { data: writeups = [], isLoading, isError } = useQuery({
    queryKey: ["admin-security-writeups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("security_writeups")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveWriteup = useMutation({
    mutationFn: async (state: WriteupFormState) => {
      const title = state.title.trim();
      const slug = slugify(state.slug || title);
      const summary = state.summary.trim();
      const contentMarkdown = state.content_markdown.trim();
      if (!title || !slug || !summary || !contentMarkdown) {
        throw new Error("Title, slug, summary, and markdown content are required.");
      }
      const publishedAt = state.content_status === "published"
        ? (state.published_at ?? new Date().toISOString())
        : state.published_at;
      const payload = {
        title,
        slug,
        summary,
        content_markdown: contentMarkdown,
        category: state.category,
        severity: state.severity,
        tools: state.toolsText.split(",").map((s) => s.trim()).filter(Boolean),
        tags: state.tagsText.split(",").map((s) => s.trim()).filter(Boolean),
        content_status: state.content_status,
        published_at: publishedAt,
      };

      if (editingId) {
        const { error } = await supabase.from("security_writeups").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("security_writeups").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      setShowPreview(false);
      void queryClient.invalidateQueries({ queryKey: ["admin-security-writeups"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["security-writeups"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not save writeup.");
    },
  });

  const togglePublish = useMutation({
    mutationFn: async (writeup: SecurityWriteup) => {
      const next: ContentStatus = writeup.content_status === "published" ? "draft" : "published";
      const publishedAt = next === "published" ? (writeup.published_at ?? new Date().toISOString()) : writeup.published_at;
      const { error } = await supabase
        .from("security_writeups")
        .update({ content_status: next, published_at: publishedAt })
        .eq("id", writeup.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-security-writeups"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["security-writeups"] });
    },
  });

  const deleteWriteup = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("security_writeups").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-security-writeups"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["security-writeups"] });
    },
  });

  function startNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setShowPreview(false);
    setFormOpen(true);
  }

  function startEdit(writeup: SecurityWriteup) {
    setEditingId(writeup.id);
    setForm({
      title: writeup.title,
      slug: writeup.slug,
      summary: writeup.summary,
      content_markdown: writeup.content_markdown,
      category: writeup.category,
      severity: writeup.severity ?? "medium",
      toolsText: (writeup.tools ?? []).join(", "),
      tagsText: (writeup.tags ?? []).join(", "),
      content_status: writeup.content_status,
      published_at: writeup.published_at,
    });
    setFormError(null);
    setShowPreview(false);
    setFormOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    saveWriteup.mutate(form);
  }

  const filtered = writeups.filter((w) => {
    const q = search.trim().toLowerCase();
    return !q || w.title.toLowerCase().includes(q) || w.category.toLowerCase().includes(q);
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">CMS</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Security Lab</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter writeups…"
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
          />
          <Button type="button" onClick={formOpen && !editingId ? () => setFormOpen(false) : startNew}>
            {formOpen && !editingId ? "Close form" : "New writeup"}
          </Button>
        </div>
      </div>

      {formOpen ? (
        <form onSubmit={handleSubmit} className="surface-card-security mt-6 space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-sm text-slate-50">{editingId ? "Edit writeup" : "Create writeup"}</h2>
            <button
              type="button"
              onClick={() => { setFormOpen(false); setEditingId(null); }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sec-title" className="mb-1 block text-sm text-slate-100">Title *</label>
              <input
                id="sec-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value, slug: editingId ? f.slug : slugify(e.target.value) }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
                required
              />
            </div>
            <div>
              <label htmlFor="sec-slug" className="mb-1 block text-sm text-slate-100">Slug *</label>
              <input
                id="sec-slug"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm outline-none focus-visible:border-emerald-400"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="sec-summary" className="mb-1 block text-sm text-slate-100">Summary *</label>
            <textarea
              id="sec-summary"
              rows={2}
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
              required
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="sec-content" className="text-sm text-slate-100">Writeup (Markdown) *</label>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-emerald-300 hover:border-emerald-400"
              >
                {showPreview ? "Hide live preview" : "Live preview"}
              </button>
            </div>
            <div className={showPreview ? "grid gap-4 lg:grid-cols-2" : ""}>
              <textarea
                id="sec-content"
                rows={12}
                value={form.content_markdown}
                onChange={(e) => setForm((f) => ({ ...f, content_markdown: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm outline-none focus-visible:border-emerald-400"
                required
              />
              {showPreview ? (
                <div className="max-h-80 overflow-y-auto rounded-md border border-slate-800 bg-[#090D16] p-4">
                  {form.content_markdown.trim() ? (
                    <Markdown content={form.content_markdown} />
                  ) : (
                    <p className="text-xs text-slate-500">Nothing to preview yet.</p>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="sec-category" className="mb-1 block text-sm text-slate-100">Category</label>
              <select
                id="sec-category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sec-severity" className="mb-1 block text-sm text-slate-100">Severity</label>
              <select
                id="sec-severity"
                value={form.severity}
                onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value as Severity }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
              >
                <option value="info">Info</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="sec-status" className="mb-1 block text-sm text-slate-100">Status</label>
              <select
                id="sec-status"
                value={form.content_status}
                onChange={(e) => setForm((f) => ({ ...f, content_status: e.target.value as ContentStatus }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sec-tools" className="mb-1 block text-sm text-slate-100">Tools (comma-separated)</label>
              <input
                id="sec-tools"
                value={form.toolsText}
                onChange={(e) => setForm((f) => ({ ...f, toolsText: e.target.value }))}
                placeholder="nmap, burpsuite, wireshark"
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="sec-tags" className="mb-1 block text-sm text-slate-100">Tags (comma-separated)</label>
              <input
                id="sec-tags"
                value={form.tagsText}
                onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
                placeholder="owasp, auth, hardening"
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-emerald-400"
              />
            </div>
          </div>

          {formError ? <p role="alert" className="text-sm text-red-400">{formError}</p> : null}

          <Button type="submit" disabled={saveWriteup.isPending}>
            {saveWriteup.isPending ? "Saving…" : editingId ? "Save changes" : "Create writeup"}
          </Button>
        </form>
      ) : null}

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load security writeups." /> : null}
        {!isLoading && !isError && filtered.length === 0 ? (
          <EmptyState title="No matching writeups." description="Create a writeup or adjust your filter." />
        ) : null}

        <div className="space-y-3">
          {filtered.map((item) => (
            <div key={item.id} className="surface-card-security flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-medium text-slate-100">{item.title}</h2>
                  <span className={item.content_status === "published" ? "tech-badge-security" : "tech-badge"}>
                    {item.content_status}
                  </span>
                  <span className="tech-badge-security">{item.category}</span>
                  {item.severity ? <span className="tech-badge">{item.severity}</span> : null}
                </div>
                <p className="mt-1 font-mono text-xs text-slate-400">/security-lab/{item.slug}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => togglePublish.mutate(item)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400"
                >
                  {item.content_status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                >
                  Edit
                </button>
                {confirmDeleteId === item.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => deleteWriteup.mutate(item.id)}
                      className="rounded-md border border-red-500/60 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-400"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-400 hover:border-red-500/60 hover:text-red-400"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
