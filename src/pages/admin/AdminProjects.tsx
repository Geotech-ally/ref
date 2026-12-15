import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getPublicUrl, STORAGE_BUCKETS, uploadFile } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import type { ContentStatus, Project, ProjectStatus, ProjectTechnology } from "@/types/database";

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

type ProjectRow = Project & { project_technologies?: ProjectTechnology[] };

type ProjectFormState = {
  title: string;
  slug: string;
  short_description: string;
  full_description: string;
  problem: string;
  solution: string;
  role: string;
  github_url: string;
  live_url: string;
  cover_image_path: string;
  status: ProjectStatus;
  content_status: ContentStatus;
  featured: boolean;
  sort_order: number;
  featuresText: string;
  technologiesText: string;
};

const EMPTY_FORM: ProjectFormState = {
  title: "",
  slug: "",
  short_description: "",
  full_description: "",
  problem: "",
  solution: "",
  role: "",
  github_url: "",
  live_url: "",
  cover_image_path: "",
  status: "completed",
  content_status: "draft",
  featured: false,
  sort_order: 0,
  featuresText: "",
  technologiesText: "",
};

export default function AdminProjects() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const { data: projects = [], isLoading, isError } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*, project_technologies(*)")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ProjectRow[];
    },
  });

  const saveProject = useMutation({
    mutationFn: async (state: ProjectFormState) => {
      const title = state.title.trim();
      const slug = slugify(state.slug || title);
      const shortDescription = state.short_description.trim();
      if (!title || !slug || !shortDescription) {
        throw new Error("Title, slug, and short description are required.");
      }
      const payload = {
        title,
        slug,
        short_description: shortDescription,
        full_description: state.full_description.trim() || null,
        problem: state.problem.trim() || null,
        solution: state.solution.trim() || null,
        role: state.role.trim() || null,
        github_url: state.github_url.trim() || null,
        live_url: state.live_url.trim() || null,
        cover_image_path: state.cover_image_path.trim() || null,
        status: state.status,
        content_status: state.content_status,
        featured: state.featured,
        sort_order: Number.isFinite(state.sort_order) ? state.sort_order : 0,
        features: state.featuresText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      };

      let targetProjectId = editingId;
      if (editingId) {
        const { error } = await supabase.from("projects").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("projects").insert(payload).select("id").single();
        if (error) throw error;
        targetProjectId = data.id;
      }

      if (targetProjectId) {
        const techs = state.technologiesText.split(",").map((s) => s.trim()).filter(Boolean);
        await supabase.from("project_technologies").delete().eq("project_id", targetProjectId);
        if (techs.length > 0) {
          const { error: techErr } = await supabase
            .from("project_technologies")
            .insert(techs.map((technology) => ({ project_id: targetProjectId as string, technology })));
          if (techErr) throw techErr;
        }
      }
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not save project.");
    },
  });

  const togglePublish = useMutation({
    mutationFn: async (project: ProjectRow) => {
      const next: ContentStatus = project.content_status === "published" ? "draft" : "published";
      const { error } = await supabase.from("projects").update({ content_status: next }).eq("id", project.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const reorderProject = useMutation({
    mutationFn: async ({ index, direction }: { index: number; direction: -1 | 1 }) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= projects.length) return;
      const current = projects[index];
      const neighbor = projects[targetIndex];
      if (!current || !neighbor) return;
      const currentOrder = current.sort_order === neighbor.sort_order ? index : current.sort_order;
      const neighborOrder = current.sort_order === neighbor.sort_order ? targetIndex : neighbor.sort_order;

      const [resA, resB] = await Promise.all([
        supabase.from("projects").update({ sort_order: neighborOrder }).eq("id", current.id),
        supabase.from("projects").update({ sort_order: currentOrder }).eq("id", neighbor.id),
      ]);
      if (resA.error) throw resA.error;
      if (resB.error) throw resB.error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const deleteProject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  async function handleImageUpload(file: File | null) {
    if (!file) return;
    setUploadingImage(true);
    setFormError(null);
    try {
      const path = await uploadFile(STORAGE_BUCKETS.projectImages, file, "image");
      setForm((f) => ({ ...f, cover_image_path: path }));
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Cover image upload failed.");
    } finally {
      setUploadingImage(false);
    }
  }

  function startNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function startEdit(project: ProjectRow) {
    setEditingId(project.id);
    setForm({
      title: project.title,
      slug: project.slug,
      short_description: project.short_description,
      full_description: project.full_description ?? "",
      problem: project.problem ?? "",
      solution: project.solution ?? "",
      role: project.role ?? "",
      github_url: project.github_url ?? "",
      live_url: project.live_url ?? "",
      cover_image_path: project.cover_image_path ?? "",
      status: project.status,
      content_status: project.content_status,
      featured: project.featured,
      sort_order: project.sort_order,
      featuresText: (project.features ?? []).join("\n"),
      technologiesText: (project.project_technologies ?? []).map((t) => t.technology).join(", "),
    });
    setFormError(null);
    setFormOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    saveProject.mutate(form);
  }

  const filtered = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    return !q || p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">CMS</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Projects</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects…"
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
          />
          <Button type="button" onClick={formOpen && !editingId ? () => setFormOpen(false) : startNew}>
            {formOpen && !editingId ? "Close form" : "New project"}
          </Button>
        </div>
      </div>

      {formOpen ? (
        <form onSubmit={handleSubmit} className="surface-card mt-6 space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-sm text-slate-50">{editingId ? "Edit project" : "Create project"}</h2>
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
              <label htmlFor="proj-title" className="mb-1 block text-sm text-slate-100">Title *</label>
              <input
                id="proj-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value, slug: editingId ? f.slug : slugify(e.target.value) }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="proj-slug" className="mb-1 block text-sm text-slate-100">Slug *</label>
              <input
                id="proj-slug"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="proj-short" className="mb-1 block text-sm text-slate-100">Short description *</label>
            <textarea
              id="proj-short"
              rows={2}
              value={form.short_description}
              onChange={(e) => setForm((f) => ({ ...f, short_description: e.target.value }))}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-problem" className="mb-1 block text-sm text-slate-100">Problem</label>
              <textarea
                id="proj-problem"
                rows={3}
                value={form.problem}
                onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="proj-solution" className="mb-1 block text-sm text-slate-100">Solution</label>
              <textarea
                id="proj-solution"
                rows={3}
                value={form.solution}
                onChange={(e) => setForm((f) => ({ ...f, solution: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-features" className="mb-1 block text-sm text-slate-100">Key features (one per line)</label>
              <textarea
                id="proj-features"
                rows={3}
                value={form.featuresText}
                onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="proj-techs" className="mb-1 block text-sm text-slate-100">Technologies (comma-separated)</label>
              <textarea
                id="proj-techs"
                rows={3}
                value={form.technologiesText}
                onChange={(e) => setForm((f) => ({ ...f, technologiesText: e.target.value }))}
                placeholder="React, TypeScript, PostgreSQL, Supabase"
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-cover" className="mb-1 block text-sm text-slate-100">Cover image path</label>
              <div className="flex gap-2">
                <input
                  id="proj-cover"
                  value={form.cover_image_path}
                  onChange={(e) => setForm((f) => ({ ...f, cover_image_path: e.target.value }))}
                  className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs outline-none focus-visible:border-sky-400"
                />
                {form.cover_image_path ? (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, cover_image_path: "" }))}
                    className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>
            <div>
              <label htmlFor="proj-cover-upload" className="mb-1 block text-sm text-slate-100">Upload cover image</label>
              <input
                id="proj-cover-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                disabled={uploadingImage}
                onChange={(e) => void handleImageUpload(e.target.files?.[0] ?? null)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300"
              />
            </div>
          </div>

          {form.cover_image_path ? (
            <img
              src={getPublicUrl(STORAGE_BUCKETS.projectImages, form.cover_image_path)}
              alt="Cover preview"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
              className="h-36 w-auto rounded-lg border border-slate-800 object-cover"
            />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="proj-role" className="mb-1 block text-sm text-slate-100">Role</label>
              <input
                id="proj-role"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="proj-github" className="mb-1 block text-sm text-slate-100">GitHub URL</label>
              <input
                id="proj-github"
                type="url"
                value={form.github_url}
                onChange={(e) => setForm((f) => ({ ...f, github_url: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="proj-live" className="mb-1 block text-sm text-slate-100">Live URL</label>
              <input
                id="proj-live"
                type="url"
                value={form.live_url}
                onChange={(e) => setForm((f) => ({ ...f, live_url: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="proj-content-status" className="mb-1 block text-sm text-slate-100">Visibility</label>
              <select
                id="proj-content-status"
                value={form.content_status}
                onChange={(e) => setForm((f) => ({ ...f, content_status: e.target.value as ContentStatus }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label htmlFor="proj-status" className="mb-1 block text-sm text-slate-100">Build status</label>
              <select
                id="proj-status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              >
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
                <option value="maintained">Maintained</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label htmlFor="proj-sort" className="mb-1 block text-sm text-slate-100">Sort order</label>
              <input
                id="proj-sort"
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) || 0 }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
              />
              Featured
            </label>
          </div>

          {formError ? <p role="alert" className="text-sm text-red-400">{formError}</p> : null}

          <Button type="submit" disabled={saveProject.isPending}>
            {saveProject.isPending ? "Saving…" : editingId ? "Save changes" : "Create project"}
          </Button>
        </form>
      ) : null}

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load projects." /> : null}
        {!isLoading && !isError && filtered.length === 0 ? (
          <EmptyState title="No matching projects." description="Create a project or adjust your filter." />
        ) : null}

        <div className="space-y-3">
          {filtered.map((project) => {
            const projectIndex = projects.findIndex((p) => p.id === project.id);
            return (
              <div key={project.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-medium text-slate-100">{project.title}</h2>
                    <span className={project.content_status === "published" ? "tech-badge-security" : "tech-badge"}>
                      {project.content_status}
                    </span>
                    {project.featured ? <span className="tech-badge">Featured</span> : null}
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-400">
                    /projects/{project.slug} · order {project.sort_order}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!search.trim() ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${project.title} up`}
                        disabled={projectIndex <= 0 || reorderProject.isPending}
                        onClick={() => reorderProject.mutate({ index: projectIndex, direction: -1 })}
                        className="rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-sky-400 disabled:opacity-40"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${project.title} down`}
                        disabled={projectIndex < 0 || projectIndex >= projects.length - 1 || reorderProject.isPending}
                        onClick={() => reorderProject.mutate({ index: projectIndex, direction: 1 })}
                        className="rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-sky-400 disabled:opacity-40"
                      >
                        <ArrowDown size={14} />
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => togglePublish.mutate(project)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400"
                  >
                    {project.content_status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(project)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                  >
                    Edit
                  </button>
                  {confirmDeleteId === project.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => deleteProject.mutate(project.id)}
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
                      onClick={() => setConfirmDeleteId(project.id)}
                      className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-400 hover:border-red-500/60 hover:text-red-400"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
