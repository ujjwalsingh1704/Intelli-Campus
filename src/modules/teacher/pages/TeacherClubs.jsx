import { useEffect, useState } from "react";
import {
  Plus,
  Users,
  Calendar,
  Trash2,
  Building2,
  UserCheck,
  Sparkles,
  CalendarPlus,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge } from "../../../shared/components/Badge";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { clubService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

const EMPTY_CLUB_FORM = {
  name: "",
  branch: "Electronics & Communication (ECE)",
  clubIncharge: "",
  vision: "",
  description: "",
  meetingTime: "",
  recruiting: true,
  recruitmentNote: "Open for student applications",
};

const EMPTY_EVENT_FORM = {
  clubId: "",
  title: "",
  category: "Hackathon",
  date: "",
  venue: "Campus Auditorium",
  description: "",
};

export default function TeacherClubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  // Dropdown action mode: "overview" | "post_event" | "recruitment"
  const [actionMode, setActionMode] = useState("overview");
  const [notice, setNotice] = useState(null);

  // Create Club modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [creatingClub, setCreatingClub] = useState(false);
  const [form, setForm] = useState(EMPTY_CLUB_FORM);

  // Process 1: Post Club Event
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);

  // Process 2: Club Recruitment
  const [recruitClubId, setRecruitClubId] = useState("");
  const [recruitOpen, setRecruitOpen] = useState(true);
  const [recruitNote, setRecruitNote] = useState("");
  const [savingRecruitment, setSavingRecruitment] = useState(false);

  const showNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const load = () => {
    setIsLoading(true);
    clubService
      .getAll()
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setClubs(list);
        if (list.length > 0) {
          setEventForm((prev) => ({
            ...prev,
            clubId: prev.clubId || list[0]._id,
          }));
          const targetRecruit =
            list.find((c) => c._id === recruitClubId) || list[0];
          setRecruitClubId(targetRecruit._id);
          setRecruitOpen(Boolean(targetRecruit.recruiting));
          setRecruitNote(targetRecruit.recruitmentNote || "");
        }
      })
      .catch(() => setClubs([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSelectRecruitClub = (id) => {
    setRecruitClubId(id);
    const c = clubs.find((item) => item._id === id);
    if (c) {
      setRecruitOpen(Boolean(c.recruiting));
      setRecruitNote(c.recruitmentNote || "");
    }
  };

  const handleCreateClub = async (e) => {
    e.preventDefault();
    setCreatingClub(true);
    try {
      await clubService.create({
        ...form,
        facultyManager: user?.name || "Faculty Advisor",
      });
      setIsModalOpen(false);
      setForm(EMPTY_CLUB_FORM);
      showNotice(
        "success",
        `Club "${form.name}" created! Announced to Students & Admin.`
      );
      load();
    } catch (err) {
      showNotice(
        "error",
        err.response?.data?.message || "Failed to create club."
      );
    } finally {
      setCreatingClub(false);
    }
  };

  const handleDeleteClub = async (club) => {
    if (!window.confirm(`Delete "${club.name}"?`)) return;
    try {
      await clubService.remove(club._id);
      showNotice("success", `Deleted club "${club.name}".`);
      load();
    } catch (err) {
      showNotice(
        "error",
        err.response?.data?.message || "Failed to delete club."
      );
    }
  };

  const handlePostClubEvent = async (e) => {
    e.preventDefault();
    if (!eventForm.clubId) {
      showNotice("error", "Please select a club first.");
      return;
    }
    setCreatingEvent(true);
    try {
      const targetClub = clubs.find((c) => c._id === eventForm.clubId);
      await clubService.addEvent(eventForm.clubId, {
        title: eventForm.title,
        category: eventForm.category,
        date: eventForm.date,
        venue: eventForm.venue,
        description: eventForm.description,
      });
      showNotice(
        "success",
        `Published "${eventForm.title}" under ${targetClub?.name || "club"} and sent to Student Announcements.`
      );
      setEventForm((prev) => ({ ...EMPTY_EVENT_FORM, clubId: prev.clubId }));
      load();
    } catch (err) {
      showNotice(
        "error",
        err.response?.data?.message || "Failed to post club event."
      );
    } finally {
      setCreatingEvent(false);
    }
  };

  const handleSaveRecruitment = async (e) => {
    e.preventDefault();
    if (!recruitClubId) return;
    setSavingRecruitment(true);
    try {
      await clubService.updateRecruitment(recruitClubId, {
        recruiting: recruitOpen,
        recruitmentNote: recruitNote,
      });
      showNotice(
        "success",
        `Recruitment settings saved (${recruitOpen ? "Open" : "Closed"}).`
      );
      load();
    } catch (err) {
      showNotice(
        "error",
        err.response?.data?.message || "Failed to update recruitment settings."
      );
    } finally {
      setSavingRecruitment(false);
    }
  };

  const handleApplicationDecision = async (clubId, appId, status) => {
    try {
      await clubService.updateApplication(clubId, appId, status);
      showNotice("success", `Application marked as ${status}.`);
      load();
    } catch (err) {
      showNotice(
        "error",
        err.response?.data?.message || "Failed to update application."
      );
    }
  };

  const selectedRecruitClub = clubs.find((c) => c._id === recruitClubId) || null;
  const selectedRecruitApps = selectedRecruitClub?.applications || [];

  return (
    <TeacherLayout title="Clubs">
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <PageHeader
          title="Campus Clubs, Events & Recruitment"
          description="Build student-proposed clubs, post club events, or manage club recruitment."
          action={
            <Button onClick={() => setIsModalOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" /> Create Club
            </Button>
          }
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

        {/* Dropdown Bar: Choose Workflow Process */}
        <Card padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink">
              Select Club Workflow
            </p>
            <p className="text-xs text-muted">
              Choose whether you want to view clubs, post a club event, or manage club recruitment.
            </p>
          </div>
          <select
            value={actionMode}
            onChange={(e) => setActionMode(e.target.value)}
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink focus:border-primary focus:outline-none sm:w-80"
          >
            <option value="overview">All Clubs Overview ({clubs.length})</option>
            <option value="post_event">Post Club Event (Dance / Hackathon / Workshop)</option>
            <option value="recruitment">Club Recruitment (Open/Close &amp; Applications)</option>
          </select>
        </Card>

        {isLoading ? (
          <p className="py-12 text-center text-sm text-muted">
            Loading clubs...
          </p>
        ) : actionMode === "post_event" ? (
          /* Process 1: Post Club Event */
          <Card padding="lg" className="mx-auto max-w-2xl space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <CalendarPlus className="h-5 w-5 text-primary" />
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Post Club Event
                </h2>
                <p className="text-xs text-muted">
                  Publish a dance event, hackathon, or workshop under a club. It also appears in Student Announcements.
                </p>
              </div>
            </div>

            {clubs.length === 0 ? (
              <p className="text-sm text-muted">
                Create a club first before posting a club event.
              </p>
            ) : (
              <form onSubmit={handlePostClubEvent} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">
                    Select Club
                  </label>
                  <select
                    required
                    value={eventForm.clubId}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, clubId: e.target.value })
                    }
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                  >
                    {clubs.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.branch || "Campus"})
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Event Title"
                  value={eventForm.title}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, title: e.target.value })
                  }
                  required
                  placeholder="e.g. GrooveFest Dance Battle / HackECE 2026"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-ink">
                      Event Type
                    </label>
                    <select
                      value={eventForm.category}
                      onChange={(e) =>
                        setEventForm({
                          ...eventForm,
                          category: e.target.value,
                        })
                      }
                      className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="Hackathon">Hackathon</option>
                      <option value="Dance Event">Dance Event</option>
                      <option value="Cultural">Cultural</option>
                      <option value="Workshop">Workshop</option>
                      <option value="Competition">Competition</option>
                    </select>
                  </div>
                  <Input
                    label="Date & Time"
                    value={eventForm.date}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, date: e.target.value })
                    }
                    required
                    placeholder="e.g. 20 Dec 2026 · 10:00 AM"
                  />
                </div>

                <Input
                  label="Venue"
                  value={eventForm.venue}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, venue: e.target.value })
                  }
                  required
                />

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">
                    Event Details
                  </label>
                  <textarea
                    rows={3}
                    value={eventForm.description}
                    onChange={(e) =>
                      setEventForm({
                        ...eventForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Rules, prizes, eligibility, team size..."
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-line pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setActionMode("overview")}
                  >
                    Back to Overview
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={creatingEvent}
                  >
                    {creatingEvent ? "Publishing..." : "Publish Club Event"}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        ) : actionMode === "recruitment" ? (
          /* Process 2: Club Recruitment */
          <div className="space-y-6">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Club Recruitment Process
                  </h2>
                  <p className="text-xs text-muted">
                    Select a club to configure recruitment status, note, and review student applications.
                  </p>
                </div>
              </div>

              {clubs.length === 0 ? (
                <p className="text-sm text-muted">No clubs available yet.</p>
              ) : (
                <form onSubmit={handleSaveRecruitment} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-ink">
                        Select Club
                      </label>
                      <select
                        value={recruitClubId}
                        onChange={(e) =>
                          handleSelectRecruitClub(e.target.value)
                        }
                        className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                      >
                        {clubs.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name} ({c.recruiting ? "Recruiting" : "Closed"})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-ink">
                        Recruitment Status
                      </label>
                      <select
                        value={recruitOpen ? "open" : "closed"}
                        onChange={(e) =>
                          setRecruitOpen(e.target.value === "open")
                        }
                        className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                      >
                        <option value="open">Open — Recruiting Students</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  </div>

                  <Input
                    label="Recruitment Note / Roles Needed"
                    value={recruitNote}
                    onChange={(e) => setRecruitNote(e.target.value)}
                    placeholder="e.g. Hiring Firmware, AI & Design Leads — Interviews Friday 4:30 PM"
                  />

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={savingRecruitment}
                    >
                      {savingRecruitment
                        ? "Saving..."
                        : "Save Recruitment Settings"}
                    </Button>
                  </div>
                </form>
              )}
            </Card>

            {selectedRecruitClub && (
              <Card padding="md" className="space-y-3">
                <h3 className="text-base font-semibold text-ink">
                  Applications for {selectedRecruitClub.name} (
                  {selectedRecruitApps.length})
                </h3>
                {selectedRecruitApps.length === 0 ? (
                  <p className="text-xs text-muted">
                    No student applications received for this club yet.
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {selectedRecruitApps.map((app) => (
                      <div
                        key={app._id}
                        className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-ink">
                              {app.fullName}
                            </p>
                            <span className="font-mono text-xs text-muted">
                              {app.studentUsn}
                            </span>
                            <Badge
                              variant={
                                app.status === "accepted"
                                  ? "success"
                                  : app.status === "rejected"
                                    ? "danger"
                                    : "warning"
                              }
                            >
                              {app.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted">
                            {app.branchSem} · Role: {app.rolePreference}
                          </p>
                          {app.skills && (
                            <p className="text-xs text-ink">
                              Skills/Note: {app.skills}
                            </p>
                          )}
                        </div>

                        {app.status === "pending" && (
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="primary"
                              className="gap-1"
                              onClick={() =>
                                handleApplicationDecision(
                                  selectedRecruitClub._id,
                                  app._id,
                                  "accepted"
                                )
                              }
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="gap-1 border border-rose-200 text-rose-700"
                              onClick={() =>
                                handleApplicationDecision(
                                  selectedRecruitClub._id,
                                  app._id,
                                  "rejected"
                                )
                              }
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </div>
        ) : clubs.length === 0 ? (
          <Card padding="lg" className="text-center text-sm text-muted">
            No clubs created yet. Click &quot;Create Club&quot; when a student
            proposes a new club!
          </Card>
        ) : (
          /* Overview Mode */
          <div className="grid gap-5 md:grid-cols-2">
            {clubs.map((c) => {
              const isCreator =
                String(c.createdBy?._id || c.createdBy) === String(user?.id);
              return (
                <Card
                  key={c._id}
                  className="flex h-full flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-semibold text-ink">
                          {c.name}
                        </h3>
                        <p className="text-xs text-muted">
                          Managed by:{" "}
                          <strong className="text-ink">
                            {c.facultyManager || c.createdBy?.name || "Faculty"}
                          </strong>
                        </p>
                      </div>
                      <Badge variant={c.recruiting ? "success" : "neutral"}>
                        {c.recruiting ? "Recruiting" : "Closed"}
                      </Badge>
                    </div>

                    {c.vision && (
                      <div className="rounded-md border border-line bg-surface p-2.5 text-xs">
                        <span className="flex items-center gap-1 font-semibold text-ink">
                          <Sparkles className="h-3.5 w-3.5 text-primary" />
                          Vision
                        </span>
                        <p className="mt-0.5 italic text-muted">
                          “{c.vision}”
                        </p>
                      </div>
                    )}

                    {c.description && (
                      <p className="text-xs leading-relaxed text-muted">
                        {c.description}
                      </p>
                    )}

                    <div className="grid gap-1.5 border-t border-line pt-2.5 text-xs text-muted sm:grid-cols-2">
                      <span className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-primary" />
                        {c.branch || "Campus-wide"}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-primary" />
                        Incharge: {c.clubIncharge || "Student Lead"}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-primary" />
                        {c.members?.length || 0} members
                      </span>
                      {c.meetingTime && (
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          {c.meetingTime}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 rounded-md border border-blue-200 bg-blue-50/40 p-3 text-xs">
                      <span className="font-semibold text-blue-900">
                        Club Events ({c.upcomingEvents?.length || 0})
                      </span>
                      {(!c.upcomingEvents ||
                        c.upcomingEvents.length === 0) && (
                        <p className="text-[11px] text-muted">
                          No events added yet. Switch dropdown to &quot;Post Club Event&quot;.
                        </p>
                      )}
                      {(c.upcomingEvents || []).map((ev, idx) => (
                        <div
                          key={ev._id || idx}
                          className="flex items-center justify-between border-t border-blue-100 pt-1.5"
                        >
                          <div>
                            <p className="font-semibold text-ink">{ev.title}</p>
                            <p className="text-[11px] text-muted">
                              {ev.date} · {ev.venue}
                            </p>
                          </div>
                          <Badge variant="primary">{ev.category}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {isCreator && (
                    <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
                      <button
                        type="button"
                        onClick={() => handleDeleteClub(c)}
                        className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Club
                      </button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {/* Create Club Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Build New Student Club"
          maxWidth="md"
        >
          <form onSubmit={handleCreateClub} className="space-y-4">
            <Input
              label="Club Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="e.g. NMIT Dance & Cultural Crew / Robotics Society"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Branch / Department"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                required
                placeholder="e.g. ECE"
              />
              <Input
                label="Student Club Incharge"
                value={form.clubIncharge}
                onChange={(e) =>
                  setForm({ ...form, clubIncharge: e.target.value })
                }
                required
                placeholder="Student who proposed / leads club"
              />
            </div>

            <Input
              label="Club Vision"
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              required
              placeholder="e.g. Foster hands-on innovation and peer collaboration."
            />

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                Description
              </label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Activities, weekly sessions, goals..."
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Meeting Schedule"
                value={form.meetingTime}
                onChange={(e) =>
                  setForm({ ...form, meetingTime: e.target.value })
                }
                placeholder="e.g. Fridays · 4:20 PM"
              />
              <Input
                label="Recruitment Note"
                value={form.recruitmentNote}
                onChange={(e) =>
                  setForm({ ...form, recruitmentNote: e.target.value })
                }
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.recruiting}
                onChange={(e) =>
                  setForm({ ...form, recruiting: e.target.checked })
                }
                className="rounded border-line text-primary"
              />
              Open for student recruitment immediately
            </label>

            <div className="flex justify-end gap-2 border-t border-line pt-3">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={creatingClub}>
                {creatingClub ? "Creating..." : "Create Club"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </TeacherLayout>
  );
}
