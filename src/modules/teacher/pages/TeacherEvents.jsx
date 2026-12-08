import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Calendar as CalendarIcon,
  Trash2,
  Bell,
  MapPin,
  AlertTriangle,
  PhoneCall,
} from "lucide-react";
import { format } from "date-fns";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Table } from "../../../shared/components/Table";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { ScheduleDocumentUpload } from "../../../shared/components/ScheduleDocumentUpload";
import { eventService } from "../../../shared/services/campusService";
import api from "../../../shared/services/api";
import { useAuth } from "../../../context/AuthContext";

const CALL_POLICY_LABELS = {
  High: "Starts 1 hr before event • Max 3 OmniDimension calls in 20 min window",
  Medium: "Starts 30 min before event • Max 2 OmniDimension calls in 15 min window",
  Low: "Starts 15 min before event • 1 OmniDimension call",
};

const EMPTY_FORM = {
  title: "",
  description: "",
  date: "",
  time: "09:00",
  durationMinutes: 60,
  venue: "Auditorium",
  priority: "High",
  category: "Academic",
  scope: "class",
  courseId: "",
  reminderEnabled: true,
};

export default function TeacherEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [clashes, setClashes] = useState([]);
  const [submitError, setSubmitError] = useState("");
  const [notice, setNotice] = useState("");
  const [docState, setDocState] = useState({ file: null, scheduleTable: null });

  const handleDocumentChange = (nextDoc) => {
    setDocState({ file: nextDoc.file, scheduleTable: nextDoc.scheduleTable });
    const d = nextDoc.extractedDetails;
    if (!d) return;
    setForm((prev) => ({
      ...prev,
      title: d.title || prev.title,
      description: d.description || prev.description,
      date: d.date || prev.date,
      time: d.time || prev.time,
      venue: d.venue || prev.venue,
      category: d.category || prev.category,
      priority: d.priority || prev.priority,
    }));
  };

  const load = () => {
    setIsLoading(true);
    eventService
      .getAll()
      .then(({ data }) => setEvents(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
    api
      .get("/courses/teacher")
      .then(({ data }) => setCourses(Array.isArray(data?.data) ? data.data : []))
      .catch(() => setCourses([]));
  }, []);

  useEffect(() => {
    if (!isModalOpen || !form.date || !form.time) {
      setClashes([]);
      return;
    }
    const timer = setTimeout(() => {
      eventService
        .checkClash({
          date: form.date,
          time: form.time,
          durationMinutes: Number(form.durationMinutes) || 60,
          venue: form.venue,
          scope: form.scope,
          departmentId: form.scope === "department" ? user?.departmentId : undefined,
          courseId: form.scope === "class" ? form.courseId || undefined : undefined,
        })
        .then(({ data }) => setClashes(data?.clashes || []))
        .catch(() => setClashes([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [
    isModalOpen,
    form.date,
    form.time,
    form.durationMinutes,
    form.venue,
    form.scope,
    form.courseId,
    user?.departmentId,
  ]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError("");
    try {
      const base = {
        ...form,
        durationMinutes: Number(form.durationMinutes) || 60,
        date: new Date(form.date).toISOString(),
        courseId: form.scope === "class" && form.courseId ? form.courseId : undefined,
        departmentId: form.scope === "department" && user?.departmentId ? user.departmentId : undefined,
      };

      let payload;
      if (docState.file) {
        const fd = new FormData();
        Object.entries(base).forEach(([k, v]) => {
          if (v !== undefined) fd.append(k, String(v));
        });
        fd.append("document", docState.file);
        if (docState.scheduleTable) {
          fd.append("scheduleTable", JSON.stringify(docState.scheduleTable));
        }
        payload = fd;
      } else {
        payload = { ...base, date: new Date(form.date) };
      }

      const { data: created } = await eventService.create(payload);
      setIsModalOpen(false);
      setForm(EMPTY_FORM);
      setClashes([]);
      setDocState({ file: null, scheduleTable: null });
      const summary = created?.notificationSummary;
      if (summary) {
        setNotice(
          `Event created! Dispatched SMS/Alert (${summary.whatsapp}), Email (${summary.email}), Calendar (${summary.calendar}), and queued ${summary.callsQueued} priority call(s).`
        );
        setTimeout(() => setNotice(""), 6000);
      }
      load();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to create event.";
      setSubmitError(msg);
      if (Array.isArray(err.response?.data?.clashes)) {
        setClashes(err.response.data.clashes);
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      await eventService.remove(id);
      load();
    } catch (err) {
      alert(err.response?.data?.message || err.message || "Failed to delete event.");
    }
  };

  const handleTriggerCalls = async (id) => {
    try {
      const { data } = await eventService.triggerCallsNow(id);
      setNotice(`Triggered ${data.processedCount} OmniDimension call attempt(s). Check Dashboard for call pickup status.`);
      setTimeout(() => setNotice(""), 5000);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to trigger calls.");
    }
  };

  const filteredEvents = events.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      (e.venue && e.venue.toLowerCase().includes(search.toLowerCase())) ||
      (e.description && e.description.toLowerCase().includes(search.toLowerCase()))
  );

  const columns = [
    {
      key: "title",
      header: "Event Details",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.title}</p>
          <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3" /> {row.venue || "Online"} · {row.durationMinutes || 60}m
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Schedule",
      render: (row) => (
        <div className="flex items-center gap-2 text-sm text-ink">
          <CalendarIcon className="w-4 h-4 text-muted" />
          {format(new Date(row.date), "MMM d, yyyy")} • {row.time}
        </div>
      ),
    },
    {
      key: "scope",
      header: "Audience",
      render: (row) => (
        <Badge variant={row.scope === "campus" ? "primary" : "secondary"}>
          {row.scope === "campus"
            ? "Campus-wide"
            : row.courseId?.code
              ? `Class ${row.courseId.code}`
              : row.scope === "class"
                ? "My Class"
                : "Department"}
        </Badge>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (row) => (
        <Badge variant={priorityToBadge(row.priority)}>{row.priority}</Badge>
      ),
    },
    {
      key: "reminderEnabled",
      header: "Notifications & Calls",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1">
          {row.reminderEnabled ? (
            <Badge variant="primary">
              <Bell className="w-3 h-3 mr-1 inline" />
              {row.callPolicy?.maxAttempts || 1}x Calls
            </Badge>
          ) : (
            <Badge variant="secondary">No Calls</Badge>
          )}
          <span className="text-[11px] text-muted">WA · Email · Cal</span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => {
        const isCreator =
          row.createdBy && (row.createdBy._id === user?.id || row.createdBy === user?.id);
        return (
          <div className="flex items-center justify-end gap-2">
            {isCreator && row.reminderEnabled && (
              <button
                type="button"
                onClick={() => handleTriggerCalls(row._id)}
                className="px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 rounded transition-colors flex items-center gap-1"
                title="Trigger OmniDimension Call Attempt Now"
              >
                <PhoneCall className="w-3.5 h-3.5" /> Call Now
              </button>
            )}
            {isCreator && (
              <button
                type="button"
                onClick={() => handleDelete(row._id)}
                className="p-1.5 text-muted hover:text-danger hover:bg-red-50 rounded transition-colors"
                title="Delete Event"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <TeacherLayout title="Events">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="animate-in fade-in duration-500 pb-8">
          <PageHeader
            title="Event & Schedule Management"
            description="Schedule events with venue & class clash protection, multi-channel alerts, and priority OmniDimension calls."
            action={
              <Button
                onClick={() => {
                  setSubmitError("");
                  setIsModalOpen(true);
                }}
                className="gap-2"
              >
                <Plus className="w-4 h-4" /> New Event
              </Button>
            }
          />

          {notice && (
            <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {notice}
            </div>
          )}

          <div className="bg-card border border-line rounded-lg shadow-sm mb-6 p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="text"
                placeholder="Search events or venues..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-line rounded-md text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-shadow"
              />
            </div>
          </div>

          <Table
            columns={columns}
            data={filteredEvents}
            isLoading={isLoading}
            emptyMessage="No events found."
          />

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Create New Event"
            maxWidth="lg"
          >
            <form onSubmit={handleCreate} className="space-y-4">
              {(clashes.length > 0 || submitError) && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 space-y-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>Schedule Clash Detected — Creation Prohibited</span>
                  </div>
                  {clashes.map((c, idx) => (
                    <p key={idx} className="text-xs pl-6">
                      • {c.message}
                    </p>
                  ))}
                  {submitError && clashes.length === 0 && (
                    <p className="text-xs pl-6">{submitError}</p>
                  )}
                </div>
              )}

              <ScheduleDocumentUpload
                file={docState.file}
                scheduleTable={docState.scheduleTable}
                onChange={handleDocumentChange}
              />

              <Input
                label="Event Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                placeholder="e.g. Online Test — Data Structures"
              />

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">
                  Description
                </label>
                <textarea
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-shadow"
                  rows={2}
                  placeholder="Briefly describe the event..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <Input
                  label="Date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
                <Input
                  label="Start Time"
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  required
                />
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">
                    Duration
                  </label>
                  <select
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, durationMinutes: Number(e.target.value) })
                    }
                  >
                    <option value={30}>30 mins</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                    <option value={120}>2 hours</option>
                    <option value={180}>3 hours</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Venue (or 'Online')"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  required
                  placeholder="e.g. Auditorium, Hall A, or Online"
                />
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">
                    Audience Scope
                  </label>
                  <select
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.scope}
                    onChange={(e) => setForm({ ...form, scope: e.target.value })}
                  >
                    <option value="class">Specific Class / Course</option>
                    <option value="department">Department Only</option>
                    <option value="campus">Campus-wide</option>
                  </select>
                </div>
              </div>

              {form.scope === "class" && courses.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">
                    Target Class / Course
                  </label>
                  <select
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.courseId}
                    onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                  >
                    <option value="">All My Classes</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.code} — {c.title} ({c.studentsCount} students)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">
                    Priority
                  </label>
                  <select
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">
                    Category
                  </label>
                  <select
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="Academic">Academic</option>
                    <option value="Exams">Exams</option>
                    <option value="Lab Exam">Lab Exam</option>
                    <option value="SEE Exam">SEE Exam</option>
                    <option value="Class">Class</option>
                    <option value="Hackathon">Hackathon</option>
                    <option value="Placement">Placement</option>
                    <option value="Cultural">Cultural</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
              </div>

              <div className="rounded-md bg-surface border border-line p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="reminderEnabled"
                    checked={form.reminderEnabled}
                    onChange={(e) =>
                      setForm({ ...form, reminderEnabled: e.target.checked })
                    }
                    className="rounded border-line text-primary focus:ring-primary"
                  />
                  <label htmlFor="reminderEnabled" className="text-sm font-medium text-ink">
                    Trigger OmniDimension Voice Calls + SMS, Email & Calendar alerts
                  </label>
                </div>
                {form.reminderEnabled && (
                  <p className="text-xs text-muted pl-6">
                    {CALL_POLICY_LABELS[form.priority]}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-line">
                <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={clashes.length > 0}>
                  Create Event
                </Button>
              </div>
            </form>
          </Modal>
        </div>
      </div>
    </TeacherLayout>
  );
}
