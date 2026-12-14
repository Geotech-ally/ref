import { useQuery } from "@tanstack/react-query";
import { Section, SectionHeading } from "@/components/layout/Section";
import { listExperience } from "@/services/experience.service";
import { AsyncSection } from "@/components/shared/AsyncStates";
import { usePageMetadata } from "@/hooks/usePageMetadata";

function formatRange(start: string, end: string | null) {
  const startYear = new Date(start).getFullYear();
  const endYear = end ? new Date(end).getFullYear() : "Present";
  return `${startYear} — ${endYear}`;
}

export default function Experience() {
  usePageMetadata({
    title: "Experience | Geoffrey Akoo",
    description: "Engineering and security experience timeline for Geoffrey Akoo.",
    path: "/experience",
  });

  const { data, isLoading, isError } = useQuery({ queryKey: ["experience"], queryFn: listExperience });

  return (
    <Section>
      <SectionHeading eyebrow="Timeline" title="Experience" />
      <AsyncSection
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data || data.length === 0}
        emptyTitle="Experience entries will appear here once published."
      >
        <ol className="space-y-10 border-l border-slate-800 pl-6">
          {data?.map((item) => {
            const isSecurity = /security|cyber|soc|audit|analyst/i.test(`${item.position} ${item.description}`);
            return (
              <li key={item.id} className={isSecurity ? "surface-card-security relative p-6 sm:p-8" : "surface-card relative p-6 sm:p-8"}>
                <span className={`absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full ${isSecurity ? "bg-emerald-400" : "bg-sky-400"}`} />
                <p className={`text-meta ${isSecurity ? "text-emerald-400" : "text-sky-400"}`}>{formatRange(item.start_date, item.end_date)}</p>
                <h3 className="text-heading-md mt-1 text-slate-50">{item.position}</h3>
                <p className="text-sm text-slate-300">
                  {item.organization}
                  {item.location ? ` · ${item.location}` : ""}
                </p>
                <p className="text-body mt-3 text-slate-400">{item.description}</p>
                {item.responsibilities?.length ? (
                  <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-slate-400">
                    {item.responsibilities.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                ) : null}
                {item.technologies?.length ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {item.technologies.map((t) => (
                      <li key={t} className={isSecurity ? "tech-badge-security" : "tech-badge"}>
                        {t}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      </AsyncSection>
    </Section>
  );
}
