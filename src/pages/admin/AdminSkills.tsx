import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingGrid } from "@/components/shared/AsyncStates";
import type { Skill, SkillCategory } from "@/types/database";

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function isSecurityCategory(name: string, slug: string): boolean {
  return /security|cyber|owasp|pentest|soc|appsec|threat/i.test(`${name} ${slug}`);
}

type CategoryWithSkills = SkillCategory & { skills: Skill[] };

export default function AdminSkills() {
  const queryClient = useQueryClient();
  const [catName, setCatName] = useState("");
  const [skillName, setSkillName] = useState("");
  const [skillCategoryId, setSkillCategoryId] = useState("");
  const [proficiencyNote, setProficiencyNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteSkillId, setConfirmDeleteSkillId] = useState<string | null>(null);

  const { data: categories = [], isLoading, isError } = useQuery({
    queryKey: ["admin-skills"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("skill_categories")
        .select("*, skills(*)")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as CategoryWithSkills[];
    },
  });

  const createCategory = useMutation({
    mutationFn: async () => {
      const name = catName.trim();
      if (!name) throw new Error("Category name is required.");
      const { error } = await supabase.from("skill_categories").insert({
        name,
        slug: slugify(name),
        sort_order: categories.length,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setCatName("");
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-skills"] });
      void queryClient.invalidateQueries({ queryKey: ["skills"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not add category.");
    },
  });

  const createSkill = useMutation({
    mutationFn: async () => {
      const name = skillName.trim();
      const targetCatId = skillCategoryId || categories[0]?.id;
      if (!name || !targetCatId) throw new Error("Skill name and category are required.");
      const { error } = await supabase.from("skills").insert({
        name,
        category_id: targetCatId,
        proficiency_note: proficiencyNote.trim() || null,
        sort_order: 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setSkillName("");
      setProficiencyNote("");
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-skills"] });
      void queryClient.invalidateQueries({ queryKey: ["skills"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Could not add skill.");
    },
  });

  const deleteSkill = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("skills").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      setConfirmDeleteSkillId(null);
      void queryClient.invalidateQueries({ queryKey: ["admin-skills"] });
      void queryClient.invalidateQueries({ queryKey: ["skills"] });
    },
  });

  function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    createCategory.mutate();
  }

  function handleAddSkill(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    createSkill.mutate();
  }

  return (
    <div>
      <div>
        <p className="text-meta">CMS</p>
        <h1 className="text-heading-lg mt-1 text-slate-50">Skills &amp; Stack</h1>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleAddCategory} className="surface-card space-y-4 p-5">
          <h2 className="text-heading-sm text-slate-50">Add category</h2>
          <div className="flex gap-3">
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Cybersecurity, Backend Development"
              className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            />
            <Button type="submit" disabled={createCategory.isPending}>
              {createCategory.isPending ? "Adding…" : "Add"}
            </Button>
          </div>
        </form>

        <form onSubmit={handleAddSkill} className="surface-card space-y-4 p-5">
          <h2 className="text-heading-sm text-slate-50">Add skill</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={skillCategoryId || categories[0]?.id || ""}
              onChange={(e) => setSkillCategoryId(e.target.value)}
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <input
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Skill name (e.g. TypeScript)"
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            />
          </div>
          <div className="flex gap-3">
            <input
              value={proficiencyNote}
              onChange={(e) => setProficiencyNote(e.target.value)}
              placeholder="Optional note (e.g. Production APIs & auth)"
              className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:border-sky-400"
            />
            <Button type="submit" disabled={createSkill.isPending || categories.length === 0}>
              {createSkill.isPending ? "Saving…" : "Add skill"}
            </Button>
          </div>
        </form>
      </div>

      {formError ? <p role="alert" className="mt-4 text-sm text-red-400">{formError}</p> : null}

      <div className="mt-8">
        {isLoading ? <LoadingGrid count={3} /> : null}
        {isError ? <ErrorState message="Could not load skill categories." /> : null}
        {!isLoading && !isError && categories.length === 0 ? (
          <EmptyState title="No skill categories yet." description="Add a category above to start organizing skills." />
        ) : null}

        <div className="grid gap-6 md:grid-cols-2">
          {categories.map((cat) => {
            const isSecurity = isSecurityCategory(cat.name, cat.slug);
            return (
              <div key={cat.id} className={isSecurity ? "surface-card-security p-5" : "surface-card p-5"}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-100">{cat.name}</h3>
                  <span className={isSecurity ? "tech-badge-security" : "tech-badge"}>
                    {isSecurity ? "Security" : "Engineering"}
                  </span>
                </div>
                <ul className="mt-4 space-y-2">
                  {(cat.skills ?? []).map((skill) => (
                    <li key={skill.id} className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm">
                      <div>
                        <span className="text-slate-100">{skill.name}</span>
                        {skill.proficiency_note ? (
                          <span className="ml-2 text-xs text-slate-400">— {skill.proficiency_note}</span>
                        ) : null}
                      </div>
                      {confirmDeleteSkillId === skill.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => deleteSkill.mutate(skill.id)}
                            className="rounded border border-red-500/60 px-2 py-0.5 text-xs text-red-400"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSkillId(null)}
                            className="rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-400"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSkillId(skill.id)}
                          className="text-xs text-slate-400 hover:text-red-400"
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                  {(cat.skills ?? []).length === 0 ? (
                    <li className="text-xs text-slate-400">No skills in this category yet.</li>
                  ) : null}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
