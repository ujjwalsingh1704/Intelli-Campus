import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Calendar,
  Check,
  Search,
  Building2,
  UserCheck,
  GraduationCap,
  Sparkles,
  CalendarDays,
  Send,
} from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge } from "../../../shared/components/Badge";
import { Modal } from "../../../shared/components/Modal";
import { Input } from "../../../shared/components/Input";
import { Button } from "../../../shared/components/Button";
import { clubService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

const MOCK_CLUBS = [
  {
    _id: "mock-club-1",
    name: "IEEE ECE & 5G Communication Society",
    branch: "Electronics & Communication (ECE)",
    recruiting: true,
    recruitmentNote:
      "Open for 2nd, 3rd & 4th year ECE students — Interviews Friday 4:30 PM",
    clubIncharge: "Aarav Kulkarni (VII Sem ECE)",
    facultyManager: "Dr. Parameshachari B D",
    vision:
      "To bridge classroom wireless theory with hands-on SDR, 5G NR, and RF hardware innovation.",
    description:
      "Conducts weekly SDR labs, antenna design sprints, IEEE paper reading circles, and national telecom hackathons.",
    meetingTime: "Fridays · 4:20 PM (Room 326)",
    upcomingEvents: [
      {
        title: "5G & Edge AI Symposium",
        date: "15 Dec 2026 · 10:00 AM",
        venue: "NMIT Auditorium, Block A",
      },
    ],
    members: Array(48).fill("m"),
    isMock: true,
  },
  {
    _id: "mock-club-2",
    name: "Embedded Systems & Robotics Club",
    branch: "ECE & Mechatronics",
    recruiting: true,
    recruitmentNote: "Recruiting Firmware, PCB Design & ROS2 leads",
    clubIncharge: "Sneha Rao (VII Sem ECE)",
    facultyManager: "Mr. Pradeep Kumar",
    vision:
      "Empowering students to build autonomous embedded hardware from bare-metal ARM firmware to field-ready robots.",
    description:
      "Focuses on ARM Cortex-M projects, RTOS, custom KiCad PCB fabrication, and inter-college robotics competitions.",
    meetingTime: "Wednesdays · 4:20 PM (Lab 234)",
    upcomingEvents: [
      {
        title: "HackECE 2026 — Embedded & IoT Hackathon",
        date: "19 Dec 2026 · 9:00 AM",
        venue: "ECE Innovation Lab (Room 234)",
      },
    ],
    members: Array(62).fill("m"),
    isMock: true,
  },
  {
    _id: "mock-club-3",
    name: "AI & Neural Computing Guild",
    branch: "ECE & Computer Science (Interdisciplinary)",
    recruiting: true,
    recruitmentNote: "Looking for ML researchers & Edge-AI builders",
    clubIncharge: "Rohan Sharma (VI Sem ECE)",
    facultyManager: "Ms. Prajna K B",
    vision:
      "Cultivating practical deep learning and Edge-AI talent through open-source research and peer mentorship.",
    description:
      "Runs Kaggle study jams, TinyML microcontroller deployments, and weekly neural network paper breakdowns.",
    meetingTime: "Thursdays · 4:20 PM (AI Lab)",
    upcomingEvents: [
      {
        title: "IEEE Signal Processing & Neural Networks Workshop",
        date: "22 Dec 2026 · 2:00 PM",
        venue: "Seminar Hall 326, ECE Block",
      },
    ],
    members: Array(74).fill("m"),
    isMock: true,
  },
  {
    _id: "mock-club-4",
    name: "VLSI & Silicon Design Forum",
    branch: "Electronics & Communication (ECE)",
    recruiting: false,
    recruitmentNote: "Next recruitment cycle opens January 2027",
    clubIncharge: "Meera Nair (VII Sem ECE)",
    facultyManager: "Dr. Raghunatha Reddy",
    vision:
      "Building industry-ready RTL, verification, and analog IC design skills before graduation.",
    description:
      "Hands-on Verilog/SystemVerilog workshops, FPGA prototyping, and Cadence Virtuoso layout sessions.",
    meetingTime: "Saturdays · 2:00 PM (Room 226)",
    upcomingEvents: [
      {
        title: "RTL Verification & FPGA Demo Day",
        date: "28 Dec 2026 · 11:00 AM",
        venue: "VLSI Lab (Room 226)",
      },
    ],
    members: Array(35).fill("m"),
    isMock: true,
  },
];

const CLUB_APPLICATIONS_KEY = "ic_student_club_applications";

function getStoredApplications() {
  try {
    const raw = localStorage.getItem(CLUB_APPLICATIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function StudentClubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [applications, setApplications] = useState(() => getStoredApplications());
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState(null);

  // Apply modal state
  const [applyClub, setApplyClub] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    studentId: "",
    branchSem: "ECE · VII Sem",
    rolePreference: "Technical / Core",
    skills: "",
  });

  const load = () => {
    setIsLoading(true);
    clubService
      .getAll()
      .then(({ data }) => {
        const apiClubs = Array.isArray(data) ? data : [];
        setClubs([...apiClubs, ...MOCK_CLUBS]);
      })
      .catch(() => {
        setClubs(MOCK_CLUBS);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openApplyModal = (club) => {
    setApplyClub(club);
    setForm({
      fullName: user?.name || "",
      studentId: user?.studentId || "",
      branchSem: "ECE · VII Sem",
      rolePreference: "Technical / Core",
      skills: "",
    });
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!applyClub) return;
    setSubmitting(true);
    try {
      if (!applyClub.isMock) {
        await clubService.apply(applyClub._id, form);
        load();
      } else {
        const next = {
          ...getStoredApplications(),
          [applyClub._id]: {
            ...form,
            appliedAt: new Date().toISOString(),
          },
        };
        localStorage.setItem(CLUB_APPLICATIONS_KEY, JSON.stringify(next));
        setApplications(next);
      }
      setNotice({
        type: "success",
        text: `Application submitted to ${applyClub.name} (${form.rolePreference}).`,
      });
      setApplyClub(null);
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err?.response?.data?.message ||
          "Failed to submit application. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hasApplied = (c) =>
    Boolean(applications[c._id]) ||
    c.applications?.some(
      (a) => String(a.studentId) === String(user?.id)
    ) ||
    c.members?.some(
      (m) => String(m?._id || m) === String(user?.id || "self")
    );

  const recruitingCount = useMemo(
    () => clubs.filter((c) => c.recruiting !== false).length,
    [clubs]
  );

  const appliedCount = useMemo(
    () => clubs.filter((c) => hasApplied(c)).length,
    [clubs, applications, user]
  );

  const filteredClubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clubs.filter((c) => {
      if (filter === "recruiting" && c.recruiting === false) return false;
      if (filter === "applied" && !hasApplied(c)) return false;
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.branch?.toLowerCase().includes(q) ||
        c.clubIncharge?.toLowerCase().includes(q) ||
        c.facultyManager?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
      );
    });
  }, [clubs, filter, search, applications, user]);

  return (
    <StudentLayout title="Clubs">
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          title="Campus Clubs, Recruitment & Club Events"
          description="Apply to recruiting clubs, view club visions, faculty managers, student incharges, and upcoming events conducted by each club."
        />

        {notice && (
          <div
            className={`flex items-center justify-between rounded-md border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `All Clubs (${clubs.length})` },
              { id: "recruiting", label: `Recruiting (${recruitingCount})` },
              { id: "applied", label: `Applied (${appliedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? "bg-primary text-white"
                    : "border border-line bg-card text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search club, branch, teacher, incharge..."
              className="w-full rounded-md border border-line bg-card py-1.5 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-muted">
            Loading campus clubs...
          </div>
        ) : filteredClubs.length === 0 ? (
          <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-line bg-card text-sm text-muted">
            No clubs match your filter.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredClubs.map((c) => {
              const applied = hasApplied(c);
              const isRecruiting = c.recruiting !== false;
              const facultyName =
                c.facultyManager || c.createdBy?.name || "Faculty Advisor";

              return (
                <Card
                  key={c._id}
                  hover
                  className="flex h-full flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-ink">
                          {c.name}
                        </h3>
                        {c.recruitmentNote && (
                          <p
                            className={`mt-0.5 text-xs font-medium ${
                              isRecruiting ? "text-emerald-700" : "text-muted"
                            }`}
                          >
                            {c.recruitmentNote}
                          </p>
                        )}
                      </div>
                      <Badge variant={isRecruiting ? "success" : "neutral"}>
                        {isRecruiting ? "Recruiting" : "Closed"}
                      </Badge>
                    </div>

                    {c.vision && (
                      <div className="rounded-md border border-line bg-surface p-3 text-xs">
                        <p className="flex items-center gap-1.5 font-semibold text-ink">
                          <Sparkles className="h-3.5 w-3.5 text-primary" />
                          Vision
                        </p>
                        <p className="mt-1 italic leading-relaxed text-muted">
                          “{c.vision}”
                        </p>
                      </div>
                    )}

                    {c.description && (
                      <p className="text-sm leading-relaxed text-muted">
                        {c.description}
                      </p>
                    )}

                    <div className="grid gap-2 border-t border-line pt-3 text-xs text-muted sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          Branch:{" "}
                          <strong className="text-ink">
                            {c.branch || "Campus-wide"}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          Club Incharge:{" "}
                          <strong className="text-ink">
                            {c.clubIncharge || "Student Coordinator"}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          Managed by:{" "}
                          <strong className="text-ink">{facultyName}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          <strong className="text-ink">
                            {c.members?.length || 0}
                          </strong>{" "}
                          members
                        </span>
                      </div>
                      {c.meetingTime && (
                        <div className="flex items-center gap-2 sm:col-span-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>
                            Schedule:{" "}
                            <strong className="text-ink">{c.meetingTime}</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Club-Conducted Events */}
                    {Array.isArray(c.upcomingEvents) &&
                      c.upcomingEvents.length > 0 && (
                        <div className="space-y-1.5 rounded-md border border-blue-200 bg-blue-50/50 p-3 text-xs">
                          <p className="flex items-center gap-1.5 font-semibold text-blue-900">
                            <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
                            Events Conducted by This Club
                          </p>
                          {c.upcomingEvents.map((ev) => (
                            <div
                              key={ev.title}
                              className="flex flex-col gap-0.5 border-t border-blue-100 pt-1.5"
                            >
                              <span className="font-semibold text-ink">
                                {ev.title}
                              </span>
                              <span className="text-[11px] text-muted">
                                {ev.date} · {ev.venue}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>

                  <div className="flex items-center justify-end border-t border-line pt-3">
                    {applied ? (
                      <button
                        type="button"
                        disabled
                        className="flex items-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Applied
                      </button>
                    ) : isRecruiting ? (
                      <button
                        type="button"
                        onClick={() => openApplyModal(c)}
                        className="btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
                      >
                        <Send className="h-3.5 w-3.5" /> Apply
                      </button>
                    ) : (
                      <span className="rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted">
                        Recruitment Closed
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Club Recruitment Application Modal */}
        <Modal
          isOpen={applyClub !== null}
          onClose={() => setApplyClub(null)}
          title={`Apply to ${applyClub?.name || "Club"}`}
          maxWidth="md"
        >
          <form onSubmit={handleApplySubmit} className="space-y-4">
            <div className="rounded-md border border-line bg-surface p-3 text-xs text-muted">
              <p>
                <strong className="text-ink">Club Incharge:</strong>{" "}
                {applyClub?.clubIncharge}
              </p>
              <p className="mt-0.5">
                <strong className="text-ink">Faculty Manager:</strong>{" "}
                {applyClub?.facultyManager}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <Input
                label="USN / Student ID"
                value={form.studentId}
                onChange={(e) =>
                  setForm({ ...form, studentId: e.target.value })
                }
                placeholder="e.g. 1NT23EC042"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Branch & Semester"
                value={form.branchSem}
                onChange={(e) =>
                  setForm({ ...form, branchSem: e.target.value })
                }
                required
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink">
                  Preferred Team / Role
                </label>
                <select
                  value={form.rolePreference}
                  onChange={(e) =>
                    setForm({ ...form, rolePreference: e.target.value })
                  }
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                >
                  <option value="Technical / Core">Technical / Core</option>
                  <option value="Hardware / Embedded">
                    Hardware / Embedded
                  </option>
                  <option value="Research / AI">Research / AI</option>
                  <option value="Events & Operations">
                    Events & Operations
                  </option>
                  <option value="Design & Media">Design & Media</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                Relevant Skills & Statement of Interest
              </label>
              <textarea
                rows={3}
                required
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="Briefly describe your skills, projects, or why you want to join..."
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setApplyClub(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Application"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </StudentLayout>
  );
}
