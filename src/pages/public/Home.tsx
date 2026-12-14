import { Link } from "react-router-dom";
import { ArrowUpRight, Code2, Database, ShieldCheck } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Section, SectionHeading } from "@/components/layout/Section";
import { LinkButton } from "@/components/ui/link-button";
import { useProfile } from "@/hooks/useProfile";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { useQuery } from "@tanstack/react-query";
import { listPublishedProjects } from "@/services/projects.service";
import type { ProjectStatus } from "@/types/database";

const STATUS_LABELS: Record<ProjectStatus, string> = {
  in_progress: "In progress",
  completed: "Completed",
  maintained: "Maintained",
  archived: "Archived",
};

const coreCapabilities = [
  {
    title: "Full-Stack Web Development",
    description: "Building complete product experiences from UI flows to backend logic and data handling.",
    domain: "engineering" as const,
  },
  {
    title: "Frontend Development",
    description: "Designing responsive, accessible interfaces with a strong focus on usability and maintainability.",
    domain: "engineering" as const,
  },
  {
    title: "Backend / API Development",
    description: "Creating reliable APIs and service layers that power applications and support business workflows.",
    domain: "engineering" as const,
  },
  {
    title: "Database Engineering",
    description: "Structuring data models and queries that keep systems consistent, scalable and easy to reason about.",
    domain: "engineering" as const,
  },
  {
    title: "Application Security",
    description: "Applying secure defaults, validation and defensive practices throughout the development lifecycle.",
    domain: "security" as const,
  },
  {
    title: "Cybersecurity Analysis",
    description: "Reviewing systems through a security lens to identify risks and improve resilience.",
    domain: "security" as const,
  },
];

const engineeringApproach = [
  { step: "Understand", description: "Clarify goals, constraints and the real user need before building.", domain: "engineering" as const },
  { step: "Design", description: "Shape maintainable systems and clear interactions grounded in good architecture.", domain: "engineering" as const },
  { step: "Build", description: "Develop scalable, practical solutions with a focus on quality and maintainability.", domain: "engineering" as const },
  { step: "Secure", description: "Apply security principles and validation to reduce risk before deployment.", domain: "security" as const },
  { step: "Improve", description: "Test, refine and iterate so the solution keeps working as it evolves.", domain: "engineering" as const },
];

export default function Home() {
  usePageMetadata({
    title: "Geoffrey Akoo | Full-Stack Web Developer & Cybersecurity Analyst",
    description: "Geoffrey Akoo builds modern web applications with security-conscious engineering and practical cybersecurity awareness.",
    path: "/",
  });

  const { data: profile } = useProfile();
  const { data: allProjects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: () => listPublishedProjects(),
  });

  const selectedProjects = [
    "saas-analytics-dashboard",
    "siaya-community-digital-hub",
    "nexacare-hms",
    "personal-portfolio",
  ]
    .map((slug) => allProjects.find((project) => project.slug === slug))
    .filter((project): project is NonNullable<typeof project> => Boolean(project));

  const projectPreview = selectedProjects.length > 0 ? selectedProjects : allProjects.slice(0, 4);

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-slate-800">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <div className="hero-glow pointer-events-none absolute -right-36 -top-36 -z-10 h-[34rem] w-[34rem] rounded-full" aria-hidden="true" />
        <Container className="grid gap-12 py-20 sm:py-28 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-32">
          <div className="fade-up">
            <p className="text-meta eyebrow-mark mb-6 flex flex-wrap items-center gap-2 text-slate-300">
              <span>{profile?.full_name ?? "Geoffrey Akoo"}</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-sans text-xs tracking-normal text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Full-Stack Web Developer · Cybersecurity Analyst
              </span>
            </p>
            <h1 className="text-display max-w-xl text-slate-50">
              <span className="block">Building useful</span>
              <span className="block text-sky-400">software,</span>
              <span className="block text-slate-400">with security in mind.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">
              {profile?.short_bio ??
                "I design and build modern web applications with security considered throughout the development lifecycle."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <LinkButton to="/projects" size="lg">View Projects <ArrowUpRight size={17} /></LinkButton>
              <LinkButton to="/contact" variant="secondary" size="lg">Contact Me</LinkButton>
              <LinkButton to="/resume" variant="ghost" size="lg">View Resume</LinkButton>
            </div>
            <p className="text-meta mt-8 flex items-center gap-2 text-slate-400">
              <span className="h-px w-8 bg-slate-700" />
              Full-stack engineering <span className="text-sky-400">/</span> Application security
            </p>
          </div>

          <div className="surface-card glass-panel fade-up p-6 sm:p-8" style={{ animationDelay: "100ms" }}>
            <div className="mb-7 flex items-center justify-between gap-4">
              <p className="text-meta text-slate-100">Professional focus</p>
              <span className="font-mono text-xs text-slate-400">01 — 03</span>
            </div>
            <ul className="space-y-4 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-400"><Code2 size={17} aria-hidden="true" /></span>
                <span>Modern full-stack web applications built with clear product thinking and maintainable architecture.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="surface-inset flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sky-300"><Database size={17} aria-hidden="true" /></span>
                <span>Database-driven systems and API workflows designed for real-world operational use.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400"><ShieldCheck size={17} aria-hidden="true" /></span>
                <span>Security-conscious engineering that considers risk, validation and resilient design from the start.</span>
              </li>
            </ul>
            <div className="mt-7 flex items-center justify-between border-t border-slate-800 pt-5">
              <span className="text-meta text-slate-400">Working across the stack</span>
              <Link to="/about" className="inline-flex items-center gap-1 text-sm text-sky-400 hover:text-sky-300 hover:underline">About me <ArrowUpRight size={14} /></Link>
            </div>
          </div>
        </Container>
      </section>

      <Section divider>
        <SectionHeading
          eyebrow="Core capabilities"
          title="What I bring to a project"
          description="Full-stack web development, API architecture, database engineering, and security-aware delivery across the product lifecycle."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {coreCapabilities.map(({ title, description, domain }) => {
            const isSecurity = domain === "security";
            return (
              <div key={title} className={isSecurity ? "surface-card-security p-6" : "surface-card p-6"}>
                <span className={isSecurity ? "tech-badge-security mb-4" : "tech-badge mb-4"}>
                  {isSecurity ? "Security" : "Engineering"}
                </span>
                <p className="text-heading-md text-slate-50">{title}</p>
                <p className="mt-3 text-body text-sm text-slate-400">{description}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <LinkButton to="/skills" variant="primary">Explore Skills</LinkButton>
          <Link
            to="/security-lab"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-emerald-500/35 bg-slate-900/80 px-5 text-sm font-semibold text-emerald-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/70 hover:bg-emerald-500/10"
          >
            Security Lab
          </Link>
        </div>
      </Section>

      <Section divider>
        <SectionHeading
          eyebrow="Selected projects"
          title="Recent work in context"
          description="A small preview of the projects represented in this portfolio, with each card linking to the detailed project view."
        />

        {projectPreview.length === 0 ? (
          <p className="text-body text-slate-400">Published projects will appear here once they are added to the portfolio.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {projectPreview.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.slug}`}
                className="surface-card group flex h-full flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-heading-md text-slate-50">{project.title}</h3>
                  <ArrowUpRight size={18} className="shrink-0 text-slate-400 transition-colors group-hover:text-sky-400" />
                </div>
                <p className="mt-3 text-sm text-slate-400">{project.short_description}</p>

                <div className="mt-auto pt-4">
                  <p className="text-meta text-slate-400">Status</p>
                  <p className="mt-1 text-sm text-slate-200">{STATUS_LABELS[project.status] ?? project.status}</p>
                </div>

                <ul className="mt-4 flex flex-wrap gap-2">
                  {project.project_technologies.slice(0, 3).map((technology) => (
                    <li key={`${project.id}-${technology.technology}`} className="tech-badge">
                      {technology.technology}
                    </li>
                  ))}
                </ul>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-8">
          <LinkButton to="/projects" variant="secondary">View All Projects</LinkButton>
        </div>
      </Section>

      <Section divider>
        <SectionHeading
          eyebrow="Engineering approach"
          title="How I approach delivery"
          description="The goal is not just to ship features, but to build solutions that are understandable, maintainable and secure."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {engineeringApproach.map(({ step, description, domain }, index) => (
            <div key={step} className={domain === "security" ? "surface-card-security p-5" : "surface-card p-5"}>
              <p className={domain === "security" ? "text-meta text-emerald-400" : "text-meta text-sky-400"}>0{index + 1}</p>
              <h3 className="mt-3 text-heading-md text-slate-50">{step}</h3>
              <p className="mt-2 text-sm text-slate-400">{description}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section divider>
        <SectionHeading
          eyebrow="Next step"
          title="Explore the portfolio and start a conversation"
          description="Whether you are reviewing the project work, learning more about the approach, or looking to connect, the next step is straightforward."
        />
        <div className="flex flex-wrap gap-3">
          <LinkButton to="/projects">Explore Projects</LinkButton>
          <LinkButton to="/about" variant="secondary">Learn More About Me</LinkButton>
          <LinkButton to="/contact" variant="ghost">Get in Touch</LinkButton>
        </div>
      </Section>
    </>
  );
}
