import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";
import companyLogo from "../../../images/company logo.png";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/skills", label: "Skills" },
  { to: "/projects", label: "Projects" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="site-header sticky top-0 z-40 border-b border-slate-800/90">
      <Container className="flex h-[4.5rem] items-center justify-between">
        <NavLink to="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 p-1 transition-colors group-hover:border-sky-400/60" aria-hidden="true">
            <img src={companyLogo} alt="" className="h-full w-full object-contain" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-slate-50">Geoffrey Akoo</span>
            <span className="font-mono text-[10px] tracking-[.12em] text-slate-400">ENGINEERING · SECURITY</span>
          </span>
        </NavLink>

        <nav className="hidden items-center gap-1 rounded-full border border-slate-800 bg-slate-900/90 p-1 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  "rounded-full px-3.5 py-2 text-[13px] text-slate-400 transition-colors duration-150 hover:bg-slate-800/80 hover:text-slate-100",
                  isActive && "bg-slate-800 text-sky-300 shadow-sm"
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center md:flex">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Online
          </span>
        </div>

        <button
          type="button"
          className="rounded-full border border-slate-800 p-2 text-slate-200 transition-colors hover:bg-slate-800 md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav-panel"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </Container>

      {open ? (
        <>
          <div
            className="fixed inset-x-0 bottom-0 top-[4.5rem] z-30 bg-black/60 backdrop-blur-xs md:hidden"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <div
            id="mobile-nav-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            className="relative z-40 border-t border-slate-800 bg-slate-900 shadow-lg md:hidden"
          >
            <Container className="flex flex-col gap-1 py-4">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "rounded-xl px-4 py-3 text-base text-slate-300 transition-colors hover:bg-slate-800 hover:text-white",
                      isActive && "bg-slate-800 text-sky-300"
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </Container>
          </div>
        </>
      ) : null}
    </header>
  );
}
