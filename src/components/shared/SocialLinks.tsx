import type { ComponentType, SVGProps } from "react";
import { SOCIAL_PROFILES } from "./SocialProfiles";
import { cn } from "@/lib/utils";

export interface SocialLinkProps {
  link: {
    label: string;
    href: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
    ariaLabel: string;
  };
  className?: string;
}

export function SocialLink({ link, className }: SocialLinkProps) {
  const { href, Icon, ariaLabel } = link;

  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className={cn(
        "social-link inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-slate-200 transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-400/60 hover:bg-slate-800 hover:text-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
        className
      )}
    >
      <Icon width={18} height={18} />
    </a>
  );
}

export { SOCIAL_PROFILES };
