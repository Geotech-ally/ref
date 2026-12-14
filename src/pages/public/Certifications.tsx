import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Section, SectionHeading } from "@/components/layout/Section";
import { listCertifications } from "@/services/certifications.service";
import { AsyncSection } from "@/components/shared/AsyncStates";
import { usePageMetadata } from "@/hooks/usePageMetadata";

export default function Certifications() {
  usePageMetadata({
    title: "Certifications | Geoffrey Akoo",
    description: "Verified certifications, structured training, and technical learning pathways for Geoffrey Akoo.",
    path: "/certifications",
  });

  const { data, isLoading, isError } = useQuery({ queryKey: ["certifications"], queryFn: listCertifications });

  return (
    <Section>
      <SectionHeading
        eyebrow="Credentials & training"
        title="Certifications and learning"
        description="A distinction is maintained between verified certifications, structured training, and technical learning pathways represented in my portfolio."
      />
      <AsyncSection
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data || data.length === 0}
        emptyTitle="Credentials and training records will appear here once they are published."
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data?.map((cert) => {
            const isSecurity = /cyber|security|network|soc|owasp|pentest/i.test(`${cert.name} ${cert.description ?? ""}`);
            return (
              <div key={cert.id} className={isSecurity ? "surface-card-security p-6" : "surface-card p-6"}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-50">{cert.name}</p>
                  <span className={isSecurity ? "tech-badge-security" : "tech-badge"}>
                    {cert.credential_url ? "Certification" : (cert.description?.toLowerCase().includes("learning") ? "Training" : "Course")}
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-300">{cert.issuer}</p>
                {cert.issue_date ? (
                  <p className="text-meta mt-2 text-slate-400">{new Date(cert.issue_date).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</p>
                ) : null}
                {cert.description ? <p className="text-body mt-3 text-sm text-slate-400">{cert.description}</p> : null}
                {cert.credential_url ? (
                  <a
                    href={cert.credential_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={`mt-4 inline-flex items-center gap-1.5 text-sm ${isSecurity ? "text-emerald-400 hover:text-emerald-300" : "text-sky-400 hover:text-sky-300"}`}
                  >
                    Verify <ExternalLink size={14} />
                  </a>
                ) : null}
              </div>
            );
          })}
        </div>
      </AsyncSection>
    </Section>
  );
}
