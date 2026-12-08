import { useEffect, useMemo, useState } from "react";
import { Calendar, MapPin, Loader2 } from "lucide-react";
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
  const [isLoading, setIsLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState(null);

  const load = () => {
    setIsLoading(true);
    eventService
      .getAll()
      .then(({ data }) => setEvents(Array.isArray(data) ? data : []))
      .catch(() =>
        setNotice({ type: "error", text: "Failed to load campus events." })
      )
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const register = async (event) => {
    setRegisteringId(event._id);
    try {
      await eventService.register(event._id);
      setNotice({
        type: "success",
        text: `Registered for "${event.title}".`,
      });
      load();
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err?.response?.data?.message || "Failed to register for event.",
      });
    } finally {
      setRegisteringId(null);
    }
  };

  const downloadCalendar = async (event) => {
    try {
      const res = await api.get(`/events/${event._id}/calendar.ics`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${event.title.replace(/[^a-z0-9]/gi, "_")}.ics`;
      a.click();
      window.URL.revokeObjectURL(url);
      await eventService.updateEngagement(event._id, {
        calendarAccepted: true,
      });
      setNotice({
        type: "success",
        text: `Calendar invite downloaded for "${event.title}".`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err?.response?.data?.message ||
          "Failed to download calendar invite.",
      });
    }
  };

  const isEventRegistered = (e) =>
    e.attendees?.some((a) => String(a?._id || a) === String(user?.id));

  const registeredCount = useMemo(
    () => events.filter((e) => isEventRegistered(e)).length,
    [events, user]
  );

  const filteredEvents = useMemo(() => {
    if (filter === "registered") {
      return events.filter((e) => isEventRegistered(e));
    }
    return events;
  }, [events, filter, user]);

  return (
    <StudentLayout title="Events">
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader
          title="Campus Events"
          description="Register for upcoming activities and export calendar invites."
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

        <div className="flex gap-2">
          {[
            { id: "all", label: `All Events (${events.length})` },
            { id: "registered", label: `Registered (${registeredCount})` },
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

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Loading campus events...
          </div>
        ) : filteredEvents.length === 0 ? (
          <Card padding="lg" className="text-center text-sm text-muted">
            {filter === "registered"
              ? "You have not registered for any events yet."
              : "No campus events scheduled right now."}
          </Card>
        ) : (
          <ul className="space-y-3">
            {filteredEvents.map((e) => {
              const isRegistered = isEventRegistered(e);
              return (
                <li key={e._id}>
                  <Card
                    padding="md"
                    className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-ink">{e.title}</p>
                        <Badge variant={priorityToBadge(e.priority)}>
                          {e.priority}
                        </Badge>
                        {e.category && (
                          <span className="rounded bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
                            {e.category}
                          </span>
                        )}
                      </div>
                      {e.description && (
                        <p className="text-xs text-muted line-clamp-2">
                          {e.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(e.date).toLocaleDateString()} at {e.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {e.venue || "Online"}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadCalendar(e)}
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface"
                      >
                        Add to Calendar
                      </button>
                      <button
                        type="button"
                        disabled={isRegistered || registeringId === e._id}
                        className={
                          isRegistered
                            ? "rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700"
                            : "btn-primary"
                        }
                        onClick={() => register(e)}
                      >
                        {registeringId === e._id
                          ? "Registering..."
                          : isRegistered
                            ? "Registered"
                            : "Register"}
                      </button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </StudentLayout>
  );
}
