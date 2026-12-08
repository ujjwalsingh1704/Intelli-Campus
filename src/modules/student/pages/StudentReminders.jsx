import { useEffect, useMemo, useState } from "react";
import { Plus, Bell, Calendar, CheckCircle2, Clock } from "lucide-react";
import { format } from "date-fns";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Button } from "../../../shared/components/Button";
import { Table } from "../../../shared/components/Table";
import { Modal } from "../../../shared/components/Modal";
import { Input } from "../../../shared/components/Input";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { voiceService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

export default function StudentReminders() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState({
    title: "",
    date: "",
    time: "09:00",
    priority: "Medium",
  });

  const load = () => {
    setIsLoading(true);
    voiceService
      .getAll()
      .then(({ data }) => setReminders(Array.isArray(data) ? data : []))
      .catch(() =>
        setNotice({ type: "error", text: "Failed to load reminders." })
      )
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const scheduledDateTime = new Date(`${form.date}T${form.time}`);
      const payload = {
        title: form.title,
        scheduledAt: scheduledDateTime,
        priority: form.priority,
        recipientId: user?.id,
        recipientName: user?.name || "Student",
        status: "pending",
      };

      await voiceService.create(payload);
      setIsModalOpen(false);
      setForm({
        title: "",
        date: "",
        time: "09:00",
        priority: "Medium",
      });
      setNotice({ type: "success", text: "Reminder scheduled successfully." });
      load();
    } catch (err) {
      console.error("Failed to create reminder:", err);
      setNotice({
        type: "error",
        text:
          err.response?.data?.message ||
          err.message ||
          "Failed to create reminder.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const summary = useMemo(() => {
    const pending = reminders.filter((r) =>
      ["pending", "scheduled"].includes(r.status)
    ).length;
    const completed = reminders.filter((r) => r.status === "completed").length;
    return { total: reminders.length, pending, completed };
  }, [reminders]);

  const columns = [
    {
      key: "title",
      header: "Reminder details",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Bell className="h-4 w-4" />
          </div>
          <div>
            <p className="font-medium text-ink">{row.title}</p>
            <p className="text-xs text-muted">
              Created by {row.createdBy ? "Faculty/Admin" : "Self"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "scheduledAt",
      header: "Scheduled Time",
      render: (row) => (
        <div className="flex items-center gap-2 text-sm text-ink">
          <Calendar className="h-4 w-4 shrink-0 text-muted" />
          {format(new Date(row.scheduledAt), "MMM d, yyyy")} •{" "}
          {format(new Date(row.scheduledAt), "HH:mm")}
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
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge
          variant={
            row.status === "completed"
              ? "success"
              : row.status === "failed"
                ? "danger"
                : "secondary"
          }
        >
          {row.status}
        </Badge>
      ),
    },
  ];

  return (
    <StudentLayout title="Reminders">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title="Smart Reminders"
          description="Schedule personal AI Voice Call reminders for upcoming deadlines and exams."
          action={
            <Button onClick={() => setIsModalOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" /> New Reminder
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

        <div className="grid gap-4 sm:grid-cols-3">
          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-ink">{summary.total}</p>
              <p className="text-xs text-muted">Total Reminders</p>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-ink">{summary.pending}</p>
              <p className="text-xs text-muted">Pending / Scheduled</p>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-ink">{summary.completed}</p>
              <p className="text-xs text-muted">Completed</p>
            </div>
          </Card>
        </div>

        <Table
          columns={columns}
          data={reminders}
          isLoading={isLoading}
          emptyMessage="No reminders scheduled yet."
        />

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Schedule Personal Voice Reminder"
          maxWidth="md"
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <Input
              label="Reminder Message"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              placeholder="e.g. Work on AI Assignment"
            />

            <div className="grid grid-cols-2 gap-4">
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
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                Priority
              </label>
              <select
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink transition-shadow focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 border-t border-line pt-4">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={isSaving}>
                {isSaving ? "Scheduling..." : "Schedule Reminder"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </StudentLayout>
  );
}
