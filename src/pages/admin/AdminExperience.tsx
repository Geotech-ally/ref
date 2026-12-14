import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import type { Experience } from "@/types/database";

type ExpFormState = {
  organization: string;
  position: string;
  location: string;
  start_date: string;
  end_date: string;
  description: string;
  responsibilitiesText: string;
  technologiesText: string;
  sort_order: number;
};

const EMPTY_FORM: ExpFormState = {
  organization: "",
  position: "",
  location: "",
  start_date: "",
  end_date: "",
  description: "",
  responsibilitiesText: "",
  technologiesText: "",
  sort_order: 0,
};

export default function AdminExperience() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ExpFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { data: entries = [], isLoading, isError } = useQuery({
    queryKey: ["admin-experience"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experience")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("start_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveEntry = useMutation({
    mutationFn: async (state: ExpFormState) => {
      if (!state.organization.trim() || !state.position.trim() || !state.start_date || !state.description.trim()) {
        throw new Error("Organization, position, start date, and description are required.");
      }
      const payload = {
        organization: state.organization.trim(),
        position: state.position.trim(),
        location: state.location.trim() || null,
        start_date: state.start_date,
        end_date: state.end_date || null,
        description: state.description.trim(),
        responsibilities: state.responsibilitiesText.split("\n").map((s) => s.trim()).filter(Boolean),
        technologies: state.technologiesText.split(",").map((s) => s.trim()).filter(Boolean),
        sort_order: Number.isFinite(state.sort_order) ? state.sort_order : 0,
      };
      if (editingId) {
        const { error } = await supabase.from("experience").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("experience").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-experience"] });
      void queryClient.invalidateQueries({ queryKey: ["experience"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not save experience entry.");
    },
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("experience").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-experience"] });
      void queryClient.invalidateQueries({ queryKey: ["experience"] });
    },
  });

  function startEdit(entry: Experience) {
    setEditingId(entry.id);
    setForm({
      organization: entry.organization,
      position: entry.position,
      location: entry.location ?? "",
      start_date: entry.start_date.slice(0, 10),
      end_date: entry.end_date ? entry.end_date.slice(0, 10) : "",
      description: entry.description,
      responsibilitiesText: (entry.responsibilities ?? []).join("\n"),
      technologiesText: (entry.technologies ?? []).join(", "),
      sort_order: entry.sort_order,
    });
    setFormError(null);
    setFormOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    saveEntry.mutate(form);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">CMS</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Experience</h1>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (formOpen && !editingId) {
              setFormOpen(false);
            } else {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setFormError(null);
              setFormOpen(true);
            }
          }}
        >
          {formOpen && !editingId ? "Close form" : "New entry"}
        </Button>
      </div>

      {formOpen ? (
        <form onSubmit={handleSubmit} className="surface-card mt-6 space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="exp-pos" className="mb-1 block text-sm text-slate-100">Position *</label>
              <input
                id="exp-pos"
                value={form.position}
                onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="exp-org" className="mb-1 block text-sm text-slate-100">Organization *</label>
              <input
                id="exp-org"
                value={form.organization}
                onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="exp-loc" className="mb-1 block text-sm text-slate-100">Location</label>
              <input
                id="exp-loc"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="exp-start" className="mb-1 block text-sm text-slate-100">Start date *</label>
              <input
                id="exp-start"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="exp-end" className="mb-1 block text-sm text-slate-100">End date (blank = Present)</label>
              <input
                id="exp-end"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="exp-desc" className="mb-1 block text-sm text-slate-100">Description *</label>
            <textarea
              id="exp-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="exp-resp" className="mb-1 block text-sm text-slate-100">Responsibilities (one per line)</label>
              <textarea
                id="exp-resp"
                rows={3}
                value={form.responsibilitiesText}
                onChange={(e) => setForm((f) => ({ ...f, responsibilitiesText: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="exp-tech" className="mb-1 block text-sm text-slate-100">Technologies (comma-separated)</label>
              <textarea
                id="exp-tech"
                rows={3}
                value={form.technologiesText}
                onChange={(e) => setForm((f) => ({ ...f, technologiesText: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          {formError ? <p role="alert" className="text-sm text-red-400">{formError}</p> : null}
          <Button type="submit" disabled={saveEntry.isPending}>
            {saveEntry.isPending ? "Saving…" : editingId ? "Save changes" : "Create entry"}
          </Button>
        </form>
      ) : null}

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load experience entries." /> : null}
        {!isLoading && !isError && entries.length === 0 ? (
          <EmptyState title="No experience entries yet." description="Add roles or internships to populate your timeline." />
        ) : null}

        <div className="space-y-3">
          {entries.map((entry) => (
            <div key={entry.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h2 className="text-base font-medium text-slate-100">{entry.position}</h2>
                <p className="mt-1 text-xs text-slate-400">
                  {entry.organization} · {entry.start_date.slice(0, 7)} — {entry.end_date ? entry.end_date.slice(0, 7) : "Present"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(entry)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                >
                  Edit
                </button>
                {confirmDeleteId === entry.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => deleteEntry.mutate(entry.id)}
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
                    onClick={() => setConfirmDeleteId(entry.id)}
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
