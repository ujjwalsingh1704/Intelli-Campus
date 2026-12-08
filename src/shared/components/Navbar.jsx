import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Award, ShieldCheck } from "lucide-react";
import { NotificationBell } from "./NotificationBell";

export function Navbar({
  events = [],
  variant = "landing",
  title = "Dashboard",
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (variant === "landing") {
    return (
      <header className="fixed top-0 left-0 right-0 z-50">
        {/* Top Institutional Utility Bar (inspired by nitte.edu.in) */}
        <div className="bg-[#0B2C5D] text-white border-b border-amber-500/40">
          <div className="mx-auto flex h-8 max-w-6xl items-center justify-between px-4 text-[11px] sm:px-6">
            <div className="flex items-center gap-3 truncate">
              <span className="font-semibold tracking-wide text-amber-300">
                NITTE (Deemed to be University)
              </span>
              <span className="hidden sm:inline text-white/60">|</span>
              <span className="hidden sm:inline text-white/85 truncate">
                Nitte Meenakshi Institute of Technology (NMIT), Bengaluru
              </span>
            </div>
            <div className="hidden md:flex items-center gap-4 text-white/85">
              <span className="inline-flex items-center gap-1">
                <Award className="h-3 w-3 text-amber-300" />
                NAAC &apos;A+&apos; Grade
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-amber-300" />
                NBA Tier-1 · NIRF Ranked
              </span>
            </div>
          </div>
        </div>

        {/* Main White Navigation Bar */}
        <div
          className={`border-b border-line transition-all ${
            scrolled
              ? "bg-card/95 shadow-md backdrop-blur-sm"
              : "bg-card"
          }`}
        >
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/nitte-logo.png"
                onError={(e) => {
                  e.currentTarget.src = "https://nitte.edu.in/img/nitte-logo.png";
                }}
                alt="Nitte University Logo"
                className="h-10 w-auto object-contain"
              />
              <div className="hidden sm:block border-l border-line pl-3">
                <p className="text-sm font-bold tracking-tight text-ink leading-tight">
                  NMIT · Intelli Campus
                </p>
                <p className="text-[11px] font-medium text-muted">
                  Smart Campus &amp; Voice AI ERP
                </p>
              </div>
            </Link>

            <nav className="hidden items-center gap-7 md:flex">
              {[
                { label: "Features", href: "#features" },
                { label: "Portals", href: "#portals" },
                { label: "About NMIT", href: "#about" },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="text-sm font-medium text-muted transition-colors hover:text-primary"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              <Link to="/login" className="btn-secondary">
                Sign In
              </Link>
              <Link to="/signup" className="btn-primary">
                Register
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-md border border-line p-2 md:hidden"
              aria-label="Menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-b border-line bg-card px-4 py-4 shadow-lg md:hidden">
            {["Features", "Portals", "About"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-muted"
              >
                {item}
              </a>
            ))}
            <div className="mt-4 flex flex-col gap-2">
              <Link to="/login" className="btn-secondary text-center">
                Sign In
              </Link>
              <Link to="/signup" className="btn-primary text-center">
                Register
              </Link>
            </div>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-card px-6">
      <h1 className="text-base font-semibold text-ink">{title}</h1>
      <NotificationBell events={events} />
    </header>
  );
}
