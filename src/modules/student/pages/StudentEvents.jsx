import { useEffect, useState } from "react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { eventService } from "../../../shared/services/campusService";
import api from "../../../shared/services/api";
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

  const downloadCalendar = async (event) => {
    try {
      const res = await api.get(`/events/${event._id}/calendar.ics`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${event.title.replace(/[^a-z0-9]/gi, "_")}.ics`;
      a.click();
      window.URL.revokeObjectURL(url);
      await eventService.updateEngagement(event._id, { calendarAccepted: true });
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to download calendar invite.");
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
            const downloadCalendar = async (event) => {
    try {
      const res = await api.get(`/events/${event._id}/calendar.ics`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${event.title.replace(/[^a-z0-9]/gi, "_")}.ics`;
      a.click();
      window.URL.revokeObjectURL(url);
      await eventService.updateEngagement(event._id, { calendarAccepted: true });
    } catch (err) {
      alert(err?.response?.data?.message || "Failed to download calendar invite.");
    }
  };

  return (
              <li key={e._id}>
                <Card
                  padding="md"
                  className="flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-ink">{e.title}</p>
                    <p className="text-sm text-muted">
                      {new Date(e.date).toLocaleDateString()} at {e.time} • {e.venue || "Online"}
                    </p>
                    <Badge variant={priorityToBadge(e.priority)} className="mt-2">
                      {e.priority}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadCalendar(e)}
                      className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface"
                    >
                      Add to Calendar
                    </button>
                    <button
                      type="button"
                      disabled={isRegistered}
                      className={isRegistered ? "rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700" : "btn-primary"}
                      onClick={() => register(e._id)}
                    >
                      {isRegistered ? "Registered" : "Register"}
                    </button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </StudentLayout>
  );
}
