import { useEffect, useState } from "react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { eventService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

export default function StudentEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);

  const load = () => {
    eventService
      .getAll()
      .then(({ data }) => setEvents(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const register = async (id) => {
    try {
      await eventService.register(id);
      load();
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to register for event.");
    }
  };

  return (
    <StudentLayout title="Events">
      <div className="mx-auto max-w-4xl">
        <PageHeader
          title="Campus events"
          description="Register for upcoming activities"
        />
        <ul className="space-y-3">
          {events.map((e) => {
            const isRegistered = e.attendees?.some((a) => String(a) === String(user?.id));
            return (
              <li key={e._id}>
                <Card
                  padding="md"
                  className="flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-ink">{e.title}</p>
                    <p className="text-sm text-muted">
                      {new Date(e.date).toLocaleDateString()} at {e.time}
                    </p>
                    <Badge variant={priorityToBadge(e.priority)} className="mt-2">
                      {e.priority}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    disabled={isRegistered}
                    className={isRegistered ? "rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700" : "btn-primary"}
                    onClick={() => register(e._id)}
                  >
                    {isRegistered ? "Registered" : "Register"}
                  </button>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </StudentLayout>
  );
}
