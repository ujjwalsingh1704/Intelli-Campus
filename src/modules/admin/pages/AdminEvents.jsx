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
import { PageHeader } from "../../../shared/components/PageHeader";
import { Table } from "../../../shared/components/Table";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { ScheduleDocumentUpload } from "../../../shared/components/ScheduleDocumentUpload";
import { eventService } from "../../../shared/services/campusService";

const CALL_POLICY_LABELS = {
  High: "Starts 1 hr before event • Max 3 OmniDimension calls in 20 min window",
  Medium: "Starts 30 min before event • Max 2 OmniDimension calls in 15 min window",
  Low: "Starts 15 min before event • 1 OmniDimension call",
};

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [clashes, setClashes] = useState([]);
  const [submitError, setSubmitError] = useState("");
  const [notice, setNotice] = useState("");
  const [docState, setDocState] = useState({ file: null, scheduleTable: null });
  const [form, setForm] = useState({
    title: "",
    description: "",
    date: "",
    time: "09:00",
    durationMinutes: 60,
    venue: "Auditorium",
    priority: "High",
    category: "Academic",
    targetAudience: "both",
    callTarget: "student",
    reminderEnabled: true,
  });

  const handleDocumentChange = (nextDoc) => {
    setDocState({ file: nextDoc.file || null, scheduleTable: nextDoc.scheduleTable || null });
    const ext = nextDoc.extractedDetails;
    if (ext) {
      setForm((prev) => ({
        ...prev,
        title: ext.title || prev.title,
        description: ext.description || prev.description,
        date: ext.date || prev.date,
        time: ext.time || prev.time,
        durationMinutes: ext.durationMinutes || prev.durationMinutes,
        venue: ext.venue || prev.venue,
        priority: ext.priority || prev.priority,
        category: ext.category || prev.category,
      }));
    }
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
          scope: "campus",
        })
        .then(({ data }) => setClashes(data?.clashes || []))
        .catch(() => setClashes([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [isModalOpen, form.date, form.time, form.durationMinutes, form.venue]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitError("");
    try {
      let payload;
      if (docState.file) {
        const fd = new FormData();
        Object.entries({
          ...form,
          durationMinutes: Number(form.durationMinutes) || 60,
          date: new Date(form.date).toISOString(),
          scope: "campus",
        }).forEach(([k, v]) => fd.append(k, String(v)));
        fd.append("document", docState.file);
        if (docState.scheduleTable) {
          fd.append("scheduleTable", JSON.stringify(docState.scheduleTable));
        }
        payload = fd;
      } else {
        payload = {
          ...form,
          durationMinutes: Number(form.durationMinutes) || 60,
          date: new Date(form.date),
          scope: "campus",
        };
      }

      const { data: created } = await eventService.create(payload);
      setIsModalOpen(false);
      setClashes([]);
      setDocState({ file: null, scheduleTable: null });
      setForm({
        title: "",
        description: "",
        date: "",
        time: "09:00",
        durationMinutes: 60,
        venue: "Auditorium",
        priority: "High",
        category: "Academic",
        targetAudience: "both",
        callTarget: "student",
        reminderEnabled: true,
      });
      const summary = created?.notificationSummary;
      if (summary) {
        setNotice(
          `Event created! Dispatched SMS/Alert (${summary.whatsapp}), Email (${summary.email}), Calendar (${summary.calendar}), and queued ${summary.callsQueued} priority call(s).`
        );
        setTimeout(() => setNotice(""), 6000);
      }
      load();
    } catch (err) {
      console.error("Event creation failed:", err);
      setSubmitError(err.response?.data?.message || err.message || "Failed to create event.");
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
      console.error("Failed to delete event:", err);
      alert(err.response?.data?.message || err.message || "Failed to delete event.");
    }
  };

  const handleTriggerCalls = async (id) => {
    try {
      const { data } = await eventService.triggerCallsNow(id);
      setNotice(`Triggered ${data.processedCount} OmniDimension call attempt(s).`);
      setTimeout(() => setNotice(""), 5000);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to trigger calls.");
    }
  };

  const filteredEvents = events.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      (e.venue && e.venue.toLowerCase().includes(search.toLowerCase())) ||
      (e.description &&
        e.description.toLowerCase().includes(search.toLowerCase())),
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
      key: "priority",
      header: "Priority",
      render: (row) => (
        <Badge variant={priorityToBadge(row.priority)}>{row.priority}</Badge>
      ),
    },
    {
      key: "reminderEnabled",
      header: "Voice AI Reminder",
      render: (row) => (
        <div className="flex items-center gap-1">
          {row.reminderEnabled ? (
            <Badge variant="primary">
              <Bell className="w-3 h-3 mr-1 inline" /> Scheduled
            </Badge>
          ) : (
            <Badge variant="secondary">None</Badge>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          {row.reminderEnabled && (
            <button
              type="button"
              onClick={() => handleTriggerCalls(row._id)}
              className="px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 rounded transition-colors flex items-center gap-1"
              title="Trigger OmniDimension Call Attempt Now"
            >
              <PhoneCall className="w-3.5 h-3.5" /> Call Now
            </button>
          )}
          <button
            type="button"
            onClick={() => handleDelete(row._id)}
            className="p-1.5 text-muted hover:text-danger hover:bg-red-50 rounded transition-colors"
            title="Delete Event"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-in fade-in duration-500 pb-8">
      <PageHeader
        title="Event Management"
        description="Schedule campus events with clash protection, multi-channel alerts, and priority voice calls."
        action={
          <Button onClick={() => { setSubmitError(""); setIsModalOpen(true); }} className="gap-2">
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
        emptyMessage="No campus events found."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Event"
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-5">
          {(clashes.length > 0 || submitError) && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>Schedule Clash Detected — Creation Prohibited</span>
              </div>
              {clashes.map((c, idx) => (
                <p key={idx} className="text-xs pl-6">• {c.message}</p>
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
            placeholder="e.g. Annual Tech Symposium"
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
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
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
              label="Time"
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
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
              >
                <option value={30}>30 mins</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
                <option value={120}>2 hours</option>
                <option value={180}>3 hours</option>
              </select>
            </div>
          </div>

          <Input
            label="Venue (or 'Online')"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
            required
            placeholder="e.g. Auditorium, Hall A, or Online"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Priority
              </label>
              <select
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-shadow"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Category
              </label>
              <select
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-shadow"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="Academic">Academic</option>
                <option value="Exams">Exams</option>
                <option value="Lab Exam">Lab Exam</option>
                <option value="SEE Exam">SEE Exam</option>
                <option value="Class">Class</option>
                <option value="Placement">Placement</option>
                <option value="Cultural">Cultural</option>
                <option value="Club">Club</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Show Event / Announcement To
              </label>
              <select
                value={form.targetAudience}
                onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                className="w-full px-3 py-2 border border-line rounded-md text-sm bg-card"
              >
                <option value="both">Students &amp; Teachers</option>
                <option value="student">Students Only</option>
                <option value="teacher">Teachers Only</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Send Voice Calls To
              </label>
              <select
                value={form.callTarget}
                onChange={(e) => setForm({ ...form, callTarget: e.target.value })}
                className="w-full px-3 py-2 border border-line rounded-md text-sm bg-card"
              >
                <option value="student">Students Only</option>
                <option value="teacher">Teachers Only</option>
                <option value="both">Students &amp; Teachers</option>
                <option value="none">No Voice Calls</option>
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

              <label
                htmlFor="reminderEnabled"
                className="text-sm font-medium text-ink"
              >
                Trigger OmniDimension Voice Calls + SMS, Email & Calendar alerts
              </label>
            </div>
            {form.reminderEnabled && (
              <p className="text-xs text-muted pl-6">{CALL_POLICY_LABELS[form.priority]}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={clashes.length > 0}>
              Create Event
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
