import { Link } from "react-router-dom";
import { Award, ShieldCheck } from "lucide-react";

export function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="flex min-h-screen bg-surface">
      <div className="hidden w-1/2 flex-col justify-between border-r border-amber-500/30 bg-gradient-to-b from-[#071D3E] via-[#0B2C5D] to-[#113A7A] p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="rounded-md bg-white px-2.5 py-1.5 shadow-sm">
            <img
              src="/nitte-logo.png"
              onError={(e) => {
                e.currentTarget.src = "https://nitte.edu.in/img/nitte-logo.png";
              }}
              alt="Nitte University Logo"
              className="h-9 w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-base font-bold tracking-wide">NMIT · Intelli Campus</p>
            <p className="text-[11px] text-amber-300">
              Nitte (Deemed to be University)
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-white/10 px-3 py-1 text-xs font-medium text-amber-200">
            <Award className="h-3.5 w-3.5 text-amber-300" />
            NAAC &apos;A+&apos; · NBA Tier-1 · NIRF Ranked
          </div>
          <h2 className="text-3xl font-bold leading-snug">
            Voice-assisted campus operations &amp; academic ERP
          </h2>
          <p className="max-w-md text-sm text-white/80 leading-relaxed">
            Unified, role-isolated access for Administrators, Faculty, and
            Students of Nitte Meenakshi Institute of Technology, Bengaluru.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-4 text-xs text-white/60">
          <span>© NMIT Bengaluru · Intelli Campus ERP</span>
          <span className="inline-flex items-center gap-1 text-amber-200/80">
            <ShieldCheck className="h-3.5 w-3.5" />
            JWT Secured
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12">
        <Link
          to="/"
          className="mb-8 flex items-center gap-3 text-ink lg:hidden"
        >
          <img
            src="/nitte-logo.png"
            onError={(e) => {
              e.currentTarget.src = "https://nitte.edu.in/img/nitte-logo.png";
            }}
            alt="Nitte Logo"
            className="h-9 w-auto object-contain"
          />
          <span className="font-bold text-ink">NMIT · Intelli Campus</span>
        </Link>
        <div className="mx-auto w-full max-w-md rounded-xl border border-line bg-card p-8 shadow-card">
          <h1 className="text-2xl font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
