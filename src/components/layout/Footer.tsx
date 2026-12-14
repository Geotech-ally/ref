import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { SOCIAL_PROFILES } from "@/components/shared/SocialProfiles";
import { SocialLink } from "@/components/shared/SocialLinks";
import { Container } from "@/components/layout/Container";
import { useProfile } from "@/hooks/useProfile";
import type { Profile } from "@/types/database";

const getSocialEntry = (profile: Profile | null | undefined, label: string) => {
  const direct = profile?.other_links?.find((entry) => entry.label.toLowerCase() === label.toLowerCase());
  if (direct?.url) return direct.url;
  if (label === "GitHub" && profile?.github_url) return profile.github_url;
  if (label === "LinkedIn" && profile?.linkedin_url) return profile.linkedin_url;
  return null;
};

export function Footer() {
  const { data: profile } = useProfile();
  const year = new Date().getFullYear();
  const isAvailable = profile?.is_available ?? true;

  const socialLinks = [
    ...SOCIAL_PROFILES.map((link) => ({
      ...link,
      href: link.href || getSocialEntry(profile, link.label) || "",
    })),
  ].filter((item) => item.href);

  return (
    <footer className="site-footer relative overflow-hidden">
      <div className="footer-glow-divider" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl"
        aria-hidden="true"
      />

      <Container className="relative grid gap-x-10 gap-y-9 py-14 sm:grid-cols-2 md:grid-cols-4 md:py-16">
        <div>
          <p className="text-heading-md text-slate-50">{profile?.full_name ?? "Geoffrey Akoo"}</p>
          <p className="text-meta mt-2 text-sky-400">
            {profile?.professional_title ?? "Full-Stack Developer + Cybersecurity Analyst"}
          </p>
          <p className="text-body mt-4 text-sm text-slate-300/90">
            I build secure, practical systems and web applications with a clear focus on reliability, maintainability, and sound engineering decisions.
          </p>
          <span
            className={`mt-5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
              isAvailable
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/25 bg-amber-500/10 text-amber-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${isAvailable ? "animate-pulse bg-emerald-400" : "bg-amber-400"}`}
              aria-hidden="true"
            />
            {isAvailable ? "Available for projects & security audits" : "Currently booked"}
          </span>
        </div>

        <div>
          <p className="text-meta mb-3 text-slate-200">Navigation</p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li><Link to="/" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Home</Link></li>
            <li><Link to="/about" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">About</Link></li>
            <li><Link to="/skills" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Skills</Link></li>
            <li><Link to="/projects" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Projects</Link></li>
            <li><Link to="/blog" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Blog</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-meta mb-3 text-slate-200">Credentials &amp; Contact</p>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li><Link to="/experience" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Experience</Link></li>
            <li><Link to="/certifications" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Certifications</Link></li>
            <li><Link to="/security-lab" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Security Lab</Link></li>
            <li><Link to="/resume" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Resume</Link></li>
            <li><Link to="/contact" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Contact</Link></li>
            <li><Link to="/privacy" className="inline-block transition-all duration-150 hover:translate-x-1 hover:text-white">Privacy</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-meta mb-3 text-slate-200">Connect</p>
          <div className="flex flex-wrap gap-3">
            {socialLinks.map((link) => (
              <SocialLink key={link.label} link={link} />
            ))}
            {profile?.email ? (
              <a
                href={`mailto:${profile.email}`}
                aria-label="Email"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-slate-200 transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-400/60 hover:bg-slate-800 hover:text-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <Mail size={18} />
              </a>
            ) : null}
          </div>
        </div>
      </Container>

      <div className="footer-bottom border-t border-slate-800/80 bg-[#080D18]/80 pt-6 pb-28 sm:pb-32">
        <Container className="flex flex-col items-start justify-between gap-2 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {year} {profile?.full_name ?? "Geoffrey Akoo"}. All rights reserved.</p>
        </Container>
      </div>
    </footer>
  );
}
