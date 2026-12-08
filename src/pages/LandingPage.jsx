import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarClock,
  Mic,
  ArrowRight,
  GraduationCap,
  Users,
  Building2,
  Layers,
  Award,
  BookOpen,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "../shared/components/Navbar";

const portals = [
  {
    icon: GraduationCap,
    role: "Student Portal",
    desc: "Access your weekly class timetable grid, exam schedules, attendance summary, assignments, and campus clubs.",
    accent: "border-t-4 border-t-[#0B2C5D]",
  },
  {
    icon: Users,
    role: "Faculty Portal",
    desc: "View teaching timetables, manage classes and assignments, host student clubs, and send priority voice reminders.",
    accent: "border-t-4 border-t-[#C89B2B]",
  },
  {
    icon: Building2,
    role: "Administration",
    desc: "Publish student & faculty PDF timetables, coordinate campus events without venue clashes, and oversee voice outreach.",
    accent: "border-t-4 border-t-[#144795]",
  },
];

const modules = [
  {
    icon: CalendarClock,
    title: "Role-Isolated Timetables",
    description:
      "Separate weekly PDF timetables for Students and Class Teachers rendered directly inside each portal's dashboard.",
  },
  {
    icon: Calendar,
    title: "Events, Circulars & Calendar",
    description:
      "Clash-checked event scheduling with CSV auto-fill, downloadable exam circulars, SMTP emails, and .ics calendar invites.",
  },
  {
    icon: Mic,
    title: "Voice-Assisted Reminders",
    description:
      "Automated OmniDimension voice outreach for high-priority exams, attendance alerts, and faculty notices.",
  },
  {
    icon: Layers,
    title: "Clubs, Academics & Analytics",
    description:
      "Faculty-approved student clubs and recruitment drives alongside live department analytics and attendance tracking.",
  },
];

const departments = [
  { code: "ECE", name: "Electronics & Communication Engineering" },
  { code: "CS", name: "Computer Science & Engineering" },
  { code: "AIML", name: "Artificial Intelligence & Machine Learning" },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar variant="landing" />

      {/* Hero Section — Nitte Institutional Navy & Gold */}
      <section className="relative bg-[#0B2C5D] pt-36 pb-16 text-white border-b-4 border-[#C89B2B]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 border border-amber-400/40 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-amber-200 rounded">
                <Award className="h-3.5 w-3.5 text-amber-300" />
                Nitte Meenakshi Institute of Technology · Bengaluru
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-tight">
                Intelli Campus Academic &amp; Communication Portal
              </h1>
              <p className="max-w-2xl text-base text-slate-200 sm:text-lg leading-relaxed">
                A centralized academic workspace connecting students, faculty,
                and administration with role-isolated timetables, exam
                circulars, calendar invites, and automated voice reminders.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded bg-[#C89B2B] px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  Sign In to Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Student / Faculty Registration
                </Link>
              </div>
            </div>

            {/* Institutional Quick-Info Card */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-white/15 bg-white p-6 text-slate-900 shadow-lg space-y-4">
                <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
                  <img
                    src="/nitte-logo.png"
                    onError={(e) => {
                      e.currentTarget.src = "https://nitte.edu.in/img/nitte-logo.png";
                    }}
                    alt="Nitte University Logo"
                    className="h-11 w-auto object-contain"
                  />
                  <div className="border-l border-slate-200 pl-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0B2C5D]">
                      Nitte (Deemed to be University)
                    </p>
                    <p className="text-xs text-slate-600">
                      NMIT Campus · Academic Year 2026–27
                    </p>
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <BookOpen className="h-4 w-4 text-[#0B2C5D] shrink-0" />
                    <span>Weekly Class &amp; Faculty Timetables</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <FileCheck2 className="h-4 w-4 text-[#0B2C5D] shrink-0" />
                    <span>MSE / Lab / SEE Exam Schedules &amp; Circulars</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-[#0B2C5D] shrink-0" />
                    <span>Role-Isolated Access for Students, Faculty &amp; Admin</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Portals */}
      <section id="portals" className="border-b border-line bg-card py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Campus Access
              </p>
              <h2 className="mt-1 text-2xl font-bold text-ink">
                Dedicated Portals by Role
              </h2>
            </div>
            <Link to="/login" className="text-sm font-semibold text-primary hover:underline">
              Proceed to Login →
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {portals.map((p) => (
              <div
                key={p.role}
                className={`rounded-md border border-line bg-surface p-6 ${p.accent}`}
              >
                <p.icon className="mb-3 h-6 w-6 text-primary" />
                <h3 className="text-base font-bold text-ink">{p.role}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section id="features" className="border-b border-line py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Platform Modules
            </p>
            <h2 className="mt-1 text-2xl font-bold text-ink">
              Built for Everyday Campus Operations
            </h2>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {modules.map((m) => (
              <div
                key={m.title}
                className="rounded-md border border-line bg-card p-6 shadow-card"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded bg-primary/10 text-primary">
                  <m.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-ink">{m.title}</h3>
                <p className="mt-1.5 text-sm text-muted leading-relaxed">
                  {m.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Departments Strip */}
      <section className="bg-card py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Participating Departments
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {departments.map((d) => (
              <div
                key={d.code}
                className="flex items-center gap-3 rounded-md border border-line bg-surface px-4 py-3.5"
              >
                <span className="rounded bg-[#0B2C5D] px-2.5 py-1 text-xs font-bold text-amber-300">
                  {d.code}
                </span>
                <span className="text-sm font-medium text-ink">{d.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Institutional Footer */}
      <footer id="about" className="border-t-4 border-[#C89B2B] bg-[#0B2C5D] py-9 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded bg-white p-1.5">
              <img
                src="/nitte-logo.png"
                onError={(e) => {
                  e.currentTarget.src = "https://nitte.edu.in/img/nitte-logo.png";
                }}
                alt="Nitte Logo"
                className="h-8 w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-semibold">
                NMIT · Intelli Campus Portal
              </p>
              <p className="text-xs text-white/75">
                Nitte Meenakshi Institute of Technology, Yelahanka, Bengaluru – 560064
              </p>
            </div>
          </div>
          <p className="text-xs text-white/75">
            Dept. of Electronics &amp; Communication Engineering · AY 2026–27
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
