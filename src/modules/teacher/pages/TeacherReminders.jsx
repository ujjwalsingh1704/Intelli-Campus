import { useEffect, useState } from "react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { voiceService } from "../../../shared/services/campusService";

export default function TeacherReminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    voiceService
      .getAll()
      .then(({ data }) => setReminders(Array.isArray(data) ? data : []))
      .catch(() => setReminders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <TeacherLayout title="Reminders">
      <div className="mx-auto max-w-3xl">
        <PageHeader
          title="Reminder system"
          description="Class and meeting reminders for students"
        />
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
                <Card padding="md" className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-ink">{r.title}</p>
                    <p className="text-sm text-muted">
                      {r.recipientName} · {new Date(r.scheduledAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={priorityToBadge(r.priority)}>{r.priority}</Badge>
                    <Badge variant="neutral">{r.status}</Badge>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </TeacherLayout>
  );
}
