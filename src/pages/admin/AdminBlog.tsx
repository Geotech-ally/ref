import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { getPublicUrl, STORAGE_BUCKETS, uploadFile } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import { Markdown } from "@/components/shared/Markdown";
import type { BlogPost, ContentStatus } from "@/types/database";

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function estimateReadingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

type BlogFormState = {
  title: string;
  slug: string;
  excerpt: string;
  content_markdown: string;
  cover_image_path: string;
  content_status: ContentStatus;
  featured: boolean;
  reading_time_minutes: string;
  published_at: string | null;
};

const EMPTY_FORM: BlogFormState = {
  title: "",
  slug: "",
  excerpt: "",
  content_markdown: "",
  cover_image_path: "",
  content_status: "draft",
  featured: false,
  reading_time_minutes: "1",
  published_at: null,
};

export default function AdminBlog() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<BlogFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [manualReadingTime, setManualReadingTime] = useState(false);

  const { data: posts = [], isLoading, isError } = useQuery({
    queryKey: ["admin-blog-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const savePost = useMutation({
    mutationFn: async (state: BlogFormState) => {
      const title = state.title.trim();
      const slug = slugify(state.slug || title);
      const excerpt = state.excerpt.trim();
      const contentMarkdown = state.content_markdown.trim();
      if (!title || !slug || !excerpt || !contentMarkdown) {
        throw new Error("Title, slug, excerpt, and markdown content are required.");
      }
      const parsedMinutes = Number.parseInt(state.reading_time_minutes, 10);
      const readingMinutes = Number.isFinite(parsedMinutes) && parsedMinutes > 0
        ? parsedMinutes
        : estimateReadingMinutes(contentMarkdown);
      const publishedAt = state.content_status === "published"
        ? (state.published_at ?? new Date().toISOString())
        : state.published_at;

      if (editingId) {
        const { error } = await supabase
          .from("blog_posts")
          .update({
            title,
            slug,
            excerpt,
            content_markdown: contentMarkdown,
            cover_image_path: state.cover_image_path.trim() || null,
            content_status: state.content_status,
            featured: state.featured,
            reading_time_minutes: readingMinutes,
            published_at: publishedAt,
          })
          .eq("id", editingId);
        if (error) throw error;
      } else {
        if (!profile?.id) throw new Error("Authenticated author profile is required.");
        const { error } = await supabase.from("blog_posts").insert({
          title,
          slug,
          excerpt,
          content_markdown: contentMarkdown,
          cover_image_path: state.cover_image_path.trim() || null,
          author_id: profile.id,
          content_status: state.content_status,
          featured: state.featured,
          reading_time_minutes: readingMinutes,
          published_at: publishedAt,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFormError(null);
      setShowPreview(false);
      setManualReadingTime(false);
      void queryClient.invalidateQueries({ queryKey: ["admin-blog-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["blog-posts"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not save blog post.");
    },
  });

  const togglePublish = useMutation({
    mutationFn: async (post: BlogPost) => {
      const next: ContentStatus = post.content_status === "published" ? "draft" : "published";
      const publishedAt = next === "published" ? (post.published_at ?? new Date().toISOString()) : post.published_at;
      const { error } = await supabase
        .from("blog_posts")
        .update({ content_status: next, published_at: publishedAt })
        .eq("id", post.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-blog-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["blog-posts"] });
    },
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("blog_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-blog-posts"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["blog-posts"] });
    },
  });

  async function handleImageUpload(file: File | null) {
    if (!file) return;
    setUploadingImage(true);
    setFormError(null);
    try {
      const path = await uploadFile(STORAGE_BUCKETS.blogImages, file, "image");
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
    setShowPreview(false);
    setManualReadingTime(false);
    setFormOpen(true);
  }

  function startEdit(post: BlogPost) {
    setEditingId(post.id);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content_markdown: post.content_markdown,
      cover_image_path: post.cover_image_path ?? "",
      content_status: post.content_status,
      featured: post.featured,
      reading_time_minutes: post.reading_time_minutes ? String(post.reading_time_minutes) : String(estimateReadingMinutes(post.content_markdown)),
      published_at: post.published_at,
    });
    setFormError(null);
    setShowPreview(false);
    setManualReadingTime(Boolean(post.reading_time_minutes));
    setFormOpen(true);
  }

  function handleContentChange(value: string) {
    setForm((f) => ({
      ...f,
      content_markdown: value,
      reading_time_minutes: manualReadingTime ? f.reading_time_minutes : String(estimateReadingMinutes(value)),
    }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    savePost.mutate(form);
  }

  const filtered = posts.filter((p) => {
    const q = search.trim().toLowerCase();
    return !q || p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-meta">CMS</p>
          <h1 className="text-heading-lg mt-1 text-slate-50">Blog</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter posts…"
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
          />
          <Button type="button" onClick={formOpen && !editingId ? () => setFormOpen(false) : startNew}>
            {formOpen && !editingId ? "Close form" : "New post"}
          </Button>
        </div>
      </div>

      {formOpen ? (
        <form onSubmit={handleSubmit} className="surface-card mt-6 space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-sm text-slate-50">{editingId ? "Edit post" : "Create post"}</h2>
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
              <label htmlFor="blog-title" className="mb-1 block text-sm text-slate-100">Title *</label>
              <input
                id="blog-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value, slug: editingId ? f.slug : slugify(e.target.value) }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="blog-slug" className="mb-1 block text-sm text-slate-100">Slug *</label>
              <input
                id="blog-slug"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="blog-excerpt" className="mb-1 block text-sm text-slate-100">Excerpt *</label>
            <textarea
              id="blog-excerpt"
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              required
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="blog-content" className="text-sm text-slate-100">Content (Markdown) *</label>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-sky-300 hover:border-sky-400"
              >
                {showPreview ? "Hide live preview" : "Live preview"}
              </button>
            </div>
            <div className={showPreview ? "grid gap-4 lg:grid-cols-2" : ""}>
              <textarea
                id="blog-content"
                rows={12}
                value={form.content_markdown}
                onChange={(e) => handleContentChange(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm outline-none focus-visible:border-sky-400"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="blog-cover" className="mb-1 block text-sm text-slate-100">Cover image path</label>
              <div className="flex gap-2">
                <input
                  id="blog-cover"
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
              <label htmlFor="blog-cover-upload" className="mb-1 block text-sm text-slate-100">Upload cover image</label>
              <input
                id="blog-cover-upload"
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
              src={getPublicUrl(STORAGE_BUCKETS.blogImages, form.cover_image_path)}
              alt="Cover preview"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
              className="h-36 w-auto rounded-lg border border-slate-800 object-cover"
            />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="blog-status" className="mb-1 block text-sm text-slate-100">Status</label>
              <select
                id="blog-status"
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
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="blog-time" className="text-sm text-slate-100">Reading time (min)</label>
                <button
                  type="button"
                  onClick={() => {
                    setManualReadingTime(false);
                    setForm((f) => ({ ...f, reading_time_minutes: String(estimateReadingMinutes(f.content_markdown)) }));
                  }}
                  className="text-xs text-sky-400 hover:underline"
                >
                  Auto-calc
                </button>
              </div>
              <input
                id="blog-time"
                type="number"
                min={1}
                value={form.reading_time_minutes}
                onChange={(e) => {
                  setManualReadingTime(true);
                  setForm((f) => ({ ...f, reading_time_minutes: e.target.value }));
                }}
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

          <Button type="submit" disabled={savePost.isPending}>
            {savePost.isPending ? "Saving…" : editingId ? "Save changes" : "Create post"}
          </Button>
        </form>
      ) : null}

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load blog posts." /> : null}
        {!isLoading && !isError && filtered.length === 0 ? (
          <EmptyState title="No matching blog posts." description="Create a post or adjust your filter." />
        ) : null}

        <div className="space-y-3">
          {filtered.map((post) => (
            <div key={post.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-medium text-slate-100">{post.title}</h2>
                  <span className={post.content_status === "published" ? "tech-badge-security" : "tech-badge"}>
                    {post.content_status}
                  </span>
                  {post.featured ? <span className="tech-badge">Featured</span> : null}
                </div>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  /blog/{post.slug}{post.reading_time_minutes ? ` · ${post.reading_time_minutes} min read` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => togglePublish.mutate(post)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400"
                >
                  {post.content_status === "published" ? "Unpublish" : "Publish"}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(post)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                >
                  Edit
                </button>
                {confirmDeleteId === post.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => deletePost.mutate(post.id)}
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
                    onClick={() => setConfirmDeleteId(post.id)}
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
