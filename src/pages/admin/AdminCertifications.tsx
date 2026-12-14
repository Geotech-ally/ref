import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import type { Certification } from "@/types/database";

type CertFormState = {
  name: string;
  issuer: string;
  issue_date: string;
  credential_id: string;
  credential_url: string;
  description: string;
  sort_order: number;
};

const EMPTY_FORM: CertFormState = {
  name: "",
  issuer: "",
  issue_date: "",
  credential_id: "",
  credential_url: "",
  description: "",
  sort_order: 0,
};

export default function AdminCertifications() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CertFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { data: certs = [], isLoading, isError } = useQuery({
    queryKey: ["admin-certifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("certifications")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("issue_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveCert = useMutation({
    mutationFn: async (state: CertFormState) => {
      if (!state.name.trim() || !state.issuer.trim() || !state.issue_date) {
        throw new Error("Certification name, issuer, and issue date are required.");
      }
      const payload = {
        name: state.name.trim(),
        issuer: state.issuer.trim(),
        issue_date: state.issue_date,
        credential_id: state.credential_id.trim() || null,
        credential_url: state.credential_url.trim() || null,
        description: state.description.trim() || null,
        sort_order: Number.isFinite(state.sort_order) ? state.sort_order : 0,
      };
      if (editingId) {
        const { error } = await supabase.from("certifications").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("certifications").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-certifications"] });
      void queryClient.invalidateQueries({ queryKey: ["certifications"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not save certification.");
    },
  });

  const deleteCert = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("certifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-certifications"] });
      void queryClient.invalidateQueries({ queryKey: ["certifications"] });
    },
  });

  function startEdit(cert: Certification) {
    setEditingId(cert.id);
    setForm({
      name: cert.name,
      issuer: cert.issuer,
      issue_date: cert.issue_date.slice(0, 10),
      credential_id: cert.credential_id ?? "",
      credential_url: cert.credential_url ?? "",
      description: cert.description ?? "",
      sort_order: cert.sort_order,
    });
    setFormError(null);
    setFormOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    saveCert.mutate(form);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">CMS</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Certifications</h1>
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
          {formOpen && !editingId ? "Close form" : "New certification"}
        </Button>
      </div>

      {formOpen ? (
        <form onSubmit={handleSubmit} className="surface-card mt-6 space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cert-name" className="mb-1 block text-sm text-slate-100">Name *</label>
              <input
                id="cert-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="cert-issuer" className="mb-1 block text-sm text-slate-100">Issuer *</label>
              <input
                id="cert-issuer"
                value={form.issuer}
                onChange={(e) => setForm((f) => ({ ...f, issuer: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="cert-date" className="mb-1 block text-sm text-slate-100">Issue date *</label>
              <input
                id="cert-date"
                type="date"
                value={form.issue_date}
                onChange={(e) => setForm((f) => ({ ...f, issue_date: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="cert-id" className="mb-1 block text-sm text-slate-100">Credential ID</label>
              <input
                id="cert-id"
                value={form.credential_id}
                onChange={(e) => setForm((f) => ({ ...f, credential_id: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="cert-url" className="mb-1 block text-sm text-slate-100">Verification URL</label>
              <input
                id="cert-url"
                type="url"
                value={form.credential_url}
                onChange={(e) => setForm((f) => ({ ...f, credential_url: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cert-desc" className="mb-1 block text-sm text-slate-100">Description</label>
            <textarea
              id="cert-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            />
          </div>

          {formError ? <p role="alert" className="text-sm text-red-400">{formError}</p> : null}
          <Button type="submit" disabled={saveCert.isPending}>
            {saveCert.isPending ? "Saving…" : editingId ? "Save changes" : "Create certification"}
          </Button>
        </form>
      ) : null}

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load certifications." /> : null}
        {!isLoading && !isError && certs.length === 0 ? (
          <EmptyState title="No certifications yet." description="Add verified credentials or training records." />
        ) : null}

        <div className="space-y-3">
          {certs.map((cert) => (
            <div key={cert.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h2 className="text-base font-medium text-slate-100">{cert.name}</h2>
                <p className="mt-1 text-xs text-slate-400">{cert.issuer} · {cert.issue_date.slice(0, 7)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(cert)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                >
                  Edit
                </button>
                {confirmDeleteId === cert.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => deleteCert.mutate(cert.id)}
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
                    onClick={() => setConfirmDeleteId(cert.id)}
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
