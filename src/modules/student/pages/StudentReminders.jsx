import { useEffect, useState } from "react";
import { Plus, Bell, Clock, Calendar } from "lucide-react";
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
      .then(({ data }) => setReminders(data))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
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
      load();
    } catch (err) {
      console.error("Failed to create reminder:", err);
      alert(err.response?.data?.message || err.message || "Failed to create reminder.");
    }
  };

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
            <p className="text-xs text-muted">Created by {row.createdBy ? "Faculty/Admin" : "Self"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "scheduledAt",
      header: "Scheduled Time",
      render: (row) => (
        <div className="flex items-center gap-2 text-sm text-ink">
          <Calendar className="h-4 w-4 text-muted shrink-0" />
          {format(new Date(row.scheduledAt), "MMM d, yyyy")} • {format(new Date(row.scheduledAt), "HH:mm")}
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
          description="Customize your alerts and schedule automatic AI Voice Calls for tasks."
          action={
            <Button onClick={() => setIsModalOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" /> New Reminder
            </Button>
          }
        />

        <div className="grid gap-6 md:grid-cols-3">
          {/* Preferences Settings Block */}
          <div className="md:col-span-1">
            <h3 className="text-lg font-semibold text-ink mb-3">Alert Channels</h3>
            <Card className="space-y-4">
              <label className="flex items-center justify-between pointer-events-auto cursor-pointer">
                <span className="text-sm font-medium text-ink">Push Notifications</span>
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-line text-primary focus:ring-primary h-4 w-4"
                />
              </label>
              <label className="flex items-center justify-between border-t border-line pt-4 pointer-events-auto cursor-pointer">
                <span className="text-sm font-medium text-ink">AI Voice Calls</span>
                <input
                  type="checkbox"
                  defaultChecked
                  className="rounded border-line text-primary focus:ring-primary h-4 w-4"
                />
              </label>
              <label className="flex items-center justify-between border-t border-line pt-4 pointer-events-auto cursor-pointer">
                <span className="text-sm font-medium text-ink">Email Summaries</span>
                <input
                  type="checkbox"
                  className="rounded border-line text-primary focus:ring-primary h-4 w-4"
                />
              </label>
            </Card>
          </div>

          {/* Voice Reminders Table Block */}
          <div className="md:col-span-2">
            <h3 className="text-lg font-semibold text-ink mb-3">Scheduled AI Voice Reminders</h3>
            <Table
              columns={columns}
              data={reminders}
              isLoading={isLoading}
              emptyMessage="No reminders scheduled."
            />
          </div>
        </div>

        {/* Schedule Reminder Modal */}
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

            <div className="flex justify-end gap-3 pt-4 border-t border-line">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Schedule Reminder
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </StudentLayout>
  );
}
