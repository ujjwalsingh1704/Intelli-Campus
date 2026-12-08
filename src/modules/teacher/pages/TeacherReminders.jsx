import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { Button } from "../../../shared/components/Button";
import { Modal } from "../../../shared/components/Modal";
import { Input } from "../../../shared/components/Input";
import { voiceService } from "../../../shared/services/campusService";
import { teacherService } from "../services/teacherService";

export default function TeacherReminders() {
  const [reminders, setReminders] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState({
    recipientId: "",
    title: "",
    date: "",
    time: "09:00",
    priority: "Medium",
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      voiceService.getAll(),
      teacherService.getStudents().catch(() => ({ data: [] })),
    ])
      .then(([remRes, stuRes]) => {
        setReminders(Array.isArray(remRes.data) ? remRes.data : []);
        const list = Array.isArray(stuRes.data) ? stuRes.data : [];
        setStudents(list.filter((u) => !u.role || u.role === "student"));
      })
      .catch(() => setReminders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.recipientId) return;
    setSaving(true);
    try {
      const target = students.find((s) => s._id === form.recipientId);
      const scheduledAt = new Date(`${form.date}T${form.time}`);
      await voiceService.create({
        title: form.title,
        scheduledAt,
        priority: form.priority,
        recipientId: form.recipientId,
        recipientName: target?.name || "Student",
      });
      setIsModalOpen(false);
      setForm({
        recipientId: "",
        title: "",
        date: "",
        time: "09:00",
        priority: "Medium",
      });
      setNotice({ type: "success", text: "Reminder scheduled for student." });
      load();
    } catch (err) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to schedule reminder.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <TeacherLayout title="Reminders">
      <div className="mx-auto max-w-3xl space-y-5">
        <PageHeader
          title="Reminder system"
          description="Schedule class and assignment reminders for students"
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

        {loading ? (
          <p className="text-sm text-muted">Loading reminders...</p>
        ) : reminders.length === 0 ? (
          <Card padding="md">
            <p className="text-sm text-muted">No reminders scheduled yet.</p>
          </Card>
        ) : (
          <ul className="space-y-2">
            {reminders.map((r) => (
              <li key={r._id}>
                <Card
                  padding="md"
                  className="flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-ink">{r.title}</p>
                    <p className="text-sm text-muted">
                      {r.recipientName} ·{" "}
                      {new Date(r.scheduledAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={priorityToBadge(r.priority)}>
                      {r.priority}
                    </Badge>
                    <Badge variant="neutral">{r.status}</Badge>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}

        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Schedule Student Reminder"
          maxWidth="md"
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                Student
              </label>
              <select
                required
                value={form.recipientId}
                onChange={(e) =>
                  setForm({ ...form, recipientId: e.target.value })
                }
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="">Select a student...</option>
                {students.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.studentId || s.email})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted">
                Teachers can schedule reminders for students only.
              </p>
            </div>

            <Input
              label="Reminder Message"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              placeholder="e.g. Submit Lab Record before Friday"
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
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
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
              <Button
                variant="primary"
                type="submit"
                disabled={saving || !form.recipientId}
              >
                {saving ? "Scheduling..." : "Schedule Reminder"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </TeacherLayout>
  );
}
