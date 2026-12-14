import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Section, SectionHeading } from "@/components/layout/Section";
import { listPublishedWriteups } from "@/services/security.service";
import { AsyncSection } from "@/components/shared/AsyncStates";
import { cn } from "@/lib/utils";

const SEVERITY_COLOR: Record<string, string> = {
  critical: "text-red-400",
  high: "text-red-400",
  medium: "text-amber-400",
  low: "text-emerald-300",
  info: "text-slate-400",
};

export default function SecurityLab() {
  const [page, setPage] = useState(0);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["security-writeups", page],
    queryFn: () => listPublishedWriteups(page),
  });

  return (
    <Section>
      <SectionHeading
        eyebrow="Security Lab"
        title="Writeups & research"
        description="Defensive analysis, tooling notes and methodology from network security, web security, Linux hardening and CTF practice. No credentials, private targets, or step-by-step exploit instructions are published here."
      />
      <AsyncSection
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data || data.writeups.length === 0}
        emptyTitle="Security writeups will appear here once published."
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.writeups.map((w) => (
            <Link key={w.id} to={`/security-lab/${w.slug}`} className="surface-card-security p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="tech-badge-security">{w.category}</span>
                {w.severity ? (
                  <span className={cn("text-meta", SEVERITY_COLOR[w.severity])}>{w.severity}</span>
                ) : null}
              </div>
              <h3 className="text-heading-md mt-3 text-slate-50">{w.title}</h3>
              <p className="text-body mt-2 text-sm text-slate-400">{w.summary}</p>
            </Link>
          ))}
        </div>
        {data && data.total > 9 ? (
          <div className="mt-8 flex gap-3">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 shadow-sm transition-colors hover:border-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={(page + 1) * 9 >= data.total}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 shadow-sm transition-colors hover:border-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </AsyncSection>
    </Section>
  );
}
