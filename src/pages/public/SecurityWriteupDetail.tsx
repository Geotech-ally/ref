import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Section } from "@/components/layout/Section";
import { getWriteupBySlug } from "@/services/security.service";
import { Markdown } from "@/components/shared/Markdown";
import { LoadingGrid, ErrorState } from "@/components/shared/AsyncStates";
import { usePageMetadata } from "@/hooks/usePageMetadata";

export default function SecurityWriteupDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: writeup, isLoading, isError } = useQuery({
    queryKey: ["writeup", slug],
    queryFn: () => getWriteupBySlug(slug as string),
    enabled: !!slug,
  });

  usePageMetadata({
    title: writeup ? `${writeup.title} | Security Lab | Geoffrey Akoo` : "Security Lab | Geoffrey Akoo",
    description: writeup ? writeup.summary : "Security engineering writeups and defensive analysis by Geoffrey Akoo.",
    path: writeup ? `/security-lab/${writeup.slug}` : "/security-lab",
  });

  return (
    <Section>
      {isLoading ? <LoadingGrid count={1} /> : null}
      {isError ? <ErrorState /> : null}
      {!isLoading && !isError && !writeup ? (
        <p className="text-body text-slate-400">
          Writeup not found. <Link to="/security-lab" className="text-emerald-400 hover:underline">Back to Security Lab</Link>
        </p>
      ) : null}
      {writeup ? (
        <article className="mx-auto max-w-3xl">
          <Link to="/security-lab" className="inline-flex items-center gap-2 text-meta text-slate-400 hover:text-emerald-400">
            ← Back to Security Lab
          </Link>

          <header className="surface-card-security mt-6 p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tech-badge-security">{writeup.category}</span>
              {writeup.severity ? <span className="tech-badge">{writeup.severity}</span> : null}
            </div>
            <h1 className="text-heading-lg mt-4 text-slate-50">{writeup.title}</h1>
            <p className="text-body mt-3 text-slate-400">{writeup.summary}</p>
            {writeup.tools?.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {writeup.tools.map((t) => (
                  <li key={t} className="tech-badge-security">{t}</li>
                ))}
              </ul>
            ) : null}
          </header>

          <div className="mt-8">
            <Markdown content={writeup.content_markdown} />
          </div>
        </article>
      ) : null}
    </Section>
  );
}
