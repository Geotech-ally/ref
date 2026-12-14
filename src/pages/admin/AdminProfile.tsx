import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { STORAGE_BUCKETS, uploadFile } from "@/lib/storage";
import { Button } from "@/components/ui/button";

export default function AdminProfile() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [professionalTitle, setProfessionalTitle] = useState("");
  const [shortBio, setShortBio] = useState("");
  const [longBio, setLongBio] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [siteTitle, setSiteTitle] = useState("");
  const [siteDescription, setSiteDescription] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const { data: siteSettings = [] } = useQuery({
    queryKey: ["admin-site-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("key, value")
        .in("key", ["site_title", "site_description", "site_url"]);
      if (error) return [];
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setProfessionalTitle(profile.professional_title ?? "");
    setShortBio(profile.short_bio ?? "");
    setLongBio(profile.long_bio ?? "");
    setLocation(profile.location ?? "");
    setEmail(profile.email ?? "");
    setPhone(profile.phone ?? "");
    setGithubUrl(profile.github_url ?? "");
    setLinkedinUrl(profile.linkedin_url ?? "");
    setResumeUrl(profile.resume_url ?? "");
    setIsAvailable(profile.is_available);
  }, [profile]);

  useEffect(() => {
    const map = new Map(siteSettings.map((row) => [row.key, row.value]));
    setSiteTitle(map.get("site_title") ?? "Geoffrey Akoo — Full-Stack Developer & Cybersecurity Analyst");
    setSiteDescription(map.get("site_description") ?? "Portfolio of Geoffrey Akoo: full-stack web engineering, APIs, databases, and application security.");
    setSiteUrl(map.get("site_url") ?? "https://geoffreyakoo.com");
  }, [siteSettings]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!profile?.id) throw new Error("Profile record not loaded.");
      if (!fullName.trim() || !professionalTitle.trim() || !shortBio.trim() || !email.trim()) {
        throw new Error("Full name, professional title, short bio, and email are required.");
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          professional_title: professionalTitle.trim(),
          short_bio: shortBio.trim(),
          long_bio: longBio.trim() || null,
          location: location.trim() || null,
          email: email.trim(),
          phone: phone.trim() || null,
          github_url: githubUrl.trim() || null,
          linkedin_url: linkedinUrl.trim() || null,
          resume_url: resumeUrl.trim() || null,
          is_available: isAvailable,
        })
        .eq("id", profile.id);
      if (error) throw error;

      const now = new Date().toISOString();
      const { error: settingsError } = await supabase.from("site_settings").upsert(
        [
          { key: "site_title", value: siteTitle.trim(), updated_at: now },
          { key: "site_description", value: siteDescription.trim(), updated_at: now },
          { key: "site_url", value: siteUrl.trim(), updated_at: now },
        ],
        { onConflict: "key" }
      );
      if (settingsError) throw settingsError;
    },
    onSuccess: () => {
      setErrorMsg(null);
      setSavedMsg("SEO & site settings saved.");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-site-settings"] });
    },
    onError: (err: unknown) => {
      setSavedMsg(null);
      setErrorMsg(err instanceof Error ? err.message : "Could not update settings.");
    },
  });

  async function handleResumeUpload(file: File | null) {
    if (!file) return;
    setUploadingResume(true);
    setErrorMsg(null);
    try {
      const path = await uploadFile(STORAGE_BUCKETS.resume, file, "document");
      setResumeUrl(path);
      setSavedMsg("Resume PDF uploaded. Click Save settings to persist the path.");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Resume upload failed.");
    } finally {
      setUploadingResume(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    setErrorMsg(null);
    saveProfile.mutate();
  }

  return (
    <div>
      <div>
        <p className="text-meta">Settings</p>
        <h1 className="text-heading-lg mt-1 text-slate-50">SEO &amp; Site Settings</h1>
        <p className="mt-2 text-sm text-slate-400">
          Updates here drive global SEO metadata, hero bio, About page, Contact channels, Resume, and Footer.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card mt-8 max-w-3xl space-y-6 p-6">
        <div className="space-y-4">
          <h2 className="text-heading-sm text-slate-100">Global SEO Metadata</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="seo-title" className="mb-1 block text-sm text-slate-100">Global meta title</label>
              <input
                id="seo-title"
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="seo-url" className="mb-1 block text-sm text-slate-100">Canonical site URL</label>
              <input
                id="seo-url"
                type="url"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>
          <div>
            <label htmlFor="seo-desc" className="mb-1 block text-sm text-slate-100">Global meta description</label>
            <textarea
              id="seo-desc"
              rows={2}
              value={siteDescription}
              onChange={(e) => setSiteDescription(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-800 pt-6">
          <h2 className="text-heading-sm text-slate-100">Identity, Bio &amp; Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="mb-1 block text-sm text-slate-100">Full name *</label>
              <input
                id="prof-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="prof-title" className="mb-1 block text-sm text-slate-100">Professional title *</label>
              <input
                id="prof-title"
                value={professionalTitle}
                onChange={(e) => setProfessionalTitle(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-short" className="mb-1 block text-sm text-slate-100">Short bio *</label>
            <textarea
              id="prof-short"
              rows={2}
              value={shortBio}
              onChange={(e) => setShortBio(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              required
            />
          </div>

          <div>
            <label htmlFor="prof-long" className="mb-1 block text-sm text-slate-100">Long bio (About page)</label>
            <textarea
              id="prof-long"
              rows={4}
              value={longBio}
              onChange={(e) => setLongBio(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prof-email" className="mb-1 block text-sm text-slate-100">Public email *</label>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
                required
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="mb-1 block text-sm text-slate-100">Phone / WhatsApp</label>
              <input
                id="prof-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="prof-location" className="mb-1 block text-sm text-slate-100">Location</label>
              <input
                id="prof-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-github" className="mb-1 block text-sm text-slate-100">GitHub URL</label>
              <input
                id="prof-github"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="prof-linkedin" className="mb-1 block text-sm text-slate-100">LinkedIn URL</label>
              <input
                id="prof-linkedin"
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-resume" className="mb-1 block text-sm text-slate-100">Resume path or URL</label>
              <input
                id="prof-resume"
                value={resumeUrl}
                onChange={(e) => setResumeUrl(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs outline-none focus-visible:border-sky-400"
              />
            </div>
            <div>
              <label htmlFor="prof-resume-file" className="mb-1 block text-sm text-slate-100">Upload Resume PDF</label>
              <input
                id="prof-resume-file"
                type="file"
                accept="application/pdf"
                disabled={uploadingResume}
                onChange={(e) => void handleResumeUpload(e.target.files?.[0] ?? null)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
            />
            Available for projects &amp; security audits
          </label>
        </div>

        {savedMsg ? <p role="status" className="text-sm text-emerald-400">{savedMsg}</p> : null}
        {errorMsg ? <p role="alert" className="text-sm text-red-400">{errorMsg}</p> : null}

        <Button type="submit" disabled={saveProfile.isPending}>
          {saveProfile.isPending ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </div>
  );
}
