import { useQuery } from "@tanstack/react-query";
import { Section, SectionHeading } from "@/components/layout/Section";
import { listSkillCategories } from "@/services/skills.service";
import { AsyncSection } from "@/components/shared/AsyncStates";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { VERIFIED_SKILL_GROUPS } from "@/content/verified-content";

const STATIC_SKILL_GROUPS = VERIFIED_SKILL_GROUPS;

const FALLBACK_SKILL_GROUPS = STATIC_SKILL_GROUPS.map((group) => ({
  title: group.title,
  description: group.description,
  technologies: [...group.technologies],
}));

const getFallbackTechnologies = (title: string): string[] => {
  const group = FALLBACK_SKILL_GROUPS.find((item) => item.title === title);
  return group?.technologies ?? [];
};

const PROJECT_CONTEXT = [
  {
    title: "DataLens — SaaS Analytics Platform",
    summary: "Multi-tenant analytics work built around secure data access, RBAC, dataset processing, and reporting workflows.",
    stack: ["Django", "FastAPI", "PostgreSQL", "JWT", "RBAC"],
  },
  {
    title: "Siaya Community Digital Hub Learning Platform",
    summary: "Learning platform work that combines a Next.js frontend, NestJS backend, and Prisma-backed data layer for course and user flows.",
    stack: ["Next.js", "NestJS", "Prisma", "REST API", "Authentication"],
  },
  {
    title: "Portfolio",
    summary: "Portfolio and CMS implementation built for a modern web stack and secure content delivery patterns.",
    stack: ["React", "TypeScript", "Vite", "Supabase", "Tailwind CSS"],
  },
  {
    title: "Health",
    summary: "Healthcare system work spanning patient, doctor, finance, pharmacy, and operational workflows in a Django-based architecture.",
    stack: ["Django", "DRF", "React", "Healthcare workflows", "API design"],
  },
];

export default function Skills() {
  usePageMetadata({
    title: "Skills | Geoffrey Akoo",
    description: "Skills and technical capabilities of Geoffrey Akoo across frontend, backend, databases, infrastructure and cybersecurity.",
    path: "/skills",
  });

  const { data, isLoading, isError } = useQuery({ queryKey: ["skills"], queryFn: listSkillCategories });

  const skillGroups = data && data.length > 0
    ? [
        {
          title: "Frontend Development",
          description: "User-facing product work built with maintainable interfaces and modern web patterns.",
          technologies: data.find((category) => /frontend/i.test(category.name))?.skills.map((skill) => skill.name) ?? getFallbackTechnologies("Frontend Development"),
        },
        {
          title: "Backend Development",
          description: "Application logic and service layers that support business workflows and product functionality.",
          technologies: data.find((category) => /backend/i.test(category.name))?.skills.map((skill) => skill.name) ?? getFallbackTechnologies("Backend Development"),
        },
        {
          title: "Databases",
          description: "Data modeling and access patterns for reliable, database-backed applications.",
          technologies: data.find((category) => /database/i.test(category.name) || /databases/i.test(category.name))?.skills.map((skill) => skill.name) ?? getFallbackTechnologies("Databases"),
        },
        {
          title: "APIs & Application Architecture",
          description: "System design patterns that connect application flows, APIs and secure data access.",
          technologies: ["REST API development", "API integration", "Authentication", "Authorization", "Backend service architecture", "Database-driven applications"],
        },
        {
          title: "DevOps / Infrastructure",
          description: "Operational awareness for environments, configuration and deployment workflows.",
          technologies: data.find((category) => /tool|platform/i.test(category.name))?.skills.map((skill) => skill.name) ?? getFallbackTechnologies("DevOps / Infrastructure"),
        },
        {
          title: "Cybersecurity",
          description: "Security-aware engineering grounded in application risk and practical system review.",
          technologies: data.find((category) => /cybersecurity/i.test(category.name))?.skills.map((skill) => skill.name) ?? getFallbackTechnologies("Cybersecurity"),
        },
      ]
    : FALLBACK_SKILL_GROUPS;

  return (
    <Section>
      <SectionHeading
        eyebrow="Capabilities"
        title="Technical capability map"
        description="A focused view of the technologies, system patterns and security-aware practices represented in this portfolio."
      />

      <AsyncSection
        isLoading={isLoading}
        isError={isError}
        isEmpty={skillGroups.length === 0}
        emptyTitle="Skill categories will appear here once published."
      >
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          {skillGroups.map((group) => {
            const isSecurity = /cybersecurity|security/i.test(group.title);
            return (
              <div key={group.title} className={isSecurity ? "surface-card-security p-6" : "surface-card p-6"}>
                <p className={isSecurity ? "text-meta text-emerald-400" : "text-meta text-sky-400"}>{group.title}</p>
                <p className="mt-3 text-sm text-slate-400">{group.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.technologies.map((technology) => (
                    <li key={`${group.title}-${technology}`} className={isSecurity ? "tech-badge-security" : "tech-badge"}>
                      {technology}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-20">
          <SectionHeading
            eyebrow="Project context"
            title="How these capabilities show up in real work"
            description="The portfolio reflects product development across full-stack web applications, community platforms, analytics products and secure architecture work."
          />
          <div className="grid gap-6 lg:grid-cols-2">
            {PROJECT_CONTEXT.map((project) => (
              <div key={project.title} className="surface-card p-6">
                <p className="text-heading-md text-slate-50">{project.title}</p>
                <p className="mt-3 text-sm text-slate-400">{project.summary}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {project.stack.map((item) => (
                    <li key={`${project.title}-${item}`} className="tech-badge">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </AsyncSection>
    </Section>
  );
}
