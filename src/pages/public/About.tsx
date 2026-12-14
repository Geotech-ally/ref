import { Section, SectionHeading } from "@/components/layout/Section";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { useProfile } from "@/hooks/useProfile";

const TRAINING = [
  { name: "Introduction to Cybersecurity", issuer: "Cisco", type: "Training", domain: "security" as const },
  { name: "Artificial Intelligence", issuer: "Cisco", type: "Training", domain: "engineering" as const },
  { name: "Basic Networking", issuer: "Cisco", type: "Training", domain: "engineering" as const },
  { name: "Introduction to JavaScript", issuer: "Learning path / course", type: "Course", domain: "engineering" as const },
  { name: "Python Essentials", issuer: "Learning path / course", type: "Course", domain: "engineering" as const },
];

const PHILOSOPHY = [
  {
    title: "Understand",
    body: "I start with the problem, the users and the constraints before deciding how to solve it.",
    domain: "engineering" as const,
  },
  {
    title: "Design",
    body: "I shape the architecture around maintainability, clarity and the trade-offs that matter to the application.",
    domain: "engineering" as const,
  },
  {
    title: "Build",
    body: "I build practical systems with clear interfaces, reliable data flows and code that is easy to extend.",
    domain: "engineering" as const,
  },
  {
    title: "Test",
    body: "I validate behavior early so the solution remains reliable as requirements and conditions evolve.",
    domain: "engineering" as const,
  },
  {
    title: "Secure",
    body: "Security is part of product quality and is considered during design, implementation and operation.",
    domain: "security" as const,
  },
  {
    title: "Improve",
    body: "I review the result, tighten the weak points and refine the solution as I learn more about the system.",
    domain: "engineering" as const,
  },
];

export default function About() {
  const { data: profile } = useProfile();

  usePageMetadata({
    title: "About | Geoffrey Akoo",
    description: "Professional profile for Geoffrey Akoo, a full-stack web developer and cybersecurity analyst focused on secure systems, modern web engineering and thoughtful application design.",
    path: "/about",
  });

  const professionalTitle = profile?.professional_title ?? "Full-Stack Developer + Cybersecurity Analyst";
  const introText = profile?.long_bio ?? profile?.short_bio ??
    "I build software systems that connect user-facing experiences with reliable backend logic, secure data handling and practical security thinking.";

  return (
    <>
      <Section>
        <p className="text-meta eyebrow-mark mb-3 text-sky-300">About</p>
        <h1 className="text-heading-lg text-slate-50">{profile?.full_name ?? "Geoffrey Akoo"}</h1>
        <p className="text-meta mt-2 text-sky-400">{professionalTitle}</p>
        <p className="text-body mt-6 max-w-3xl text-slate-400">{introText}</p>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Professional profile" title="Who I am" />
        <div className="max-w-3xl space-y-4 text-body text-slate-400">
          <p>
            I build software systems at the intersection of product development and security-conscious engineering: web applications that are usable, maintainable, and designed with clear consideration for real-world risk.
          </p>
          <p>
            I enjoy connecting interfaces, APIs, data models and system behavior into a single coherent product. My background in full-stack development is paired with a cybersecurity lens, which helps me think carefully about authentication, authorization, validation, secure data access and resilient design.
          </p>
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Education" title="Academic background" />
        <div className="surface-card max-w-3xl p-6">
          <span className="tech-badge mb-3">Degree Program</span>
          <p className="text-heading-md text-slate-50">Bachelor of Science in Information and Communication Technology</p>
          <p className="mt-3 text-body text-slate-300">Jaramogi Oginga Odinga University of Science and Technology (JOOUST)</p>
          <p className="mt-3 text-meta text-slate-500">September 2023 – April 2027</p>
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Training & learning" title="Technical background beyond formal education" />
        <div className="grid gap-4 md:grid-cols-2">
          {TRAINING.map((item) => {
            const isSecurity = item.domain === "security";
            return (
              <div key={`${item.name}-${item.type}`} className={isSecurity ? "surface-card-security p-6" : "surface-card p-6"}>
                <span className={isSecurity ? "tech-badge-security" : "tech-badge"}>{item.type}</span>
                <p className="mt-3 text-heading-md text-slate-50">{item.name}</p>
                <p className="mt-2 text-sm text-slate-400">{item.issuer}</p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="What I do" title="Full-stack development and cybersecurity" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="surface-card p-6">
            <span className="tech-badge mb-3">Engineering</span>
            <p className="text-heading-md text-slate-50">Full-Stack Web Development</p>
            <p className="mt-3 text-body text-slate-400">
              I work across the stack to build modern web applications, from frontend experiences and product flows to backend logic, API integrations and database-backed workflows.
            </p>
          </div>
          <div className="surface-card-security p-6">
            <span className="tech-badge-security mb-3">Security</span>
            <p className="text-heading-md text-slate-50">Cybersecurity Analysis</p>
            <p className="mt-3 text-body text-slate-400">
              I apply a security mindset to the systems I build, thinking about access control, data handling, validation, secure API design and the broader system risks that shape reliable software.
            </p>
          </div>
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Development focus" title="Where I work across the stack" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            "Frontend development",
            "Backend development",
            "API engineering",
            "Database design and data access",
            "Application architecture",
            "Deployment and infrastructure awareness",
          ].map((item) => (
            <div key={item} className="surface-card p-5">
              <p className="text-sm font-medium text-slate-100">{item}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Security mindset" title="How cybersecurity shapes my work" />
        <div className="surface-card-security max-w-3xl space-y-4 p-6 text-body text-slate-300">
          <p>
            Security is not treated as a separate layer added at the end of a project. It informs how I design software, how I validate input, how I handle data access and how I think about authentication, authorization, least privilege and secure defaults.
          </p>
          <p>
            I pay attention to the practical details that matter in real systems: secure API design, defensive coding practices, application validation, tenant-aware access patterns where relevant, and OWASP-aware development habits. I do not assume that any system is automatically secure; I build with the right controls and continue improving as risks are identified.
          </p>
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Technical approach" title="How I approach technical work" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {PHILOSOPHY.map((item) => {
            const isSecurity = item.domain === "security";
            return (
              <div key={item.title} className={isSecurity ? "surface-card-security p-5" : "surface-card p-5"}>
                <p className={isSecurity ? "font-semibold text-emerald-300" : "font-semibold text-sky-300"}>{item.title}</p>
                <p className="text-body mt-2 text-sm text-slate-400">{item.body}</p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section divider>
        <SectionHeading eyebrow="Professional direction" title="Where I’m headed" />
        <div className="max-w-3xl text-body text-slate-400">
          <p>
            I am interested in building practical software systems that solve real problems and continuing to develop expertise across both full-stack engineering and cybersecurity. I value work that combines product thinking, secure design and technical craftsmanship, and I am motivated by systems that are useful, maintainable and resilient.
          </p>
        </div>
      </Section>
    </>
  );
}
