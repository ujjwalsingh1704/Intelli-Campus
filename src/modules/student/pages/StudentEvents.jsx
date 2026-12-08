import { useEffect, useMemo, useState } from "react";
import { Calendar, MapPin, Loader2 } from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { eventService } from "../../../shared/services/campusService";
import api from "../../../shared/services/api";
import { useAuth } from "../../../context/AuthContext";

const MOCK_EVENTS = [
  {
    _id: "mock-ev-1",
    title: "5G & Edge AI Symposium",
    description:
      "Keynote talks on 5G NR Massive MIMO, URLLC, and edge intelligence with industry engineers.",
    date: "2026-12-15T00:00:00.000Z",
    time: "10:00 AM",
    venue: "NMIT Auditorium, Block A",
    priority: "High",
    category: "Technical",
    attendees: [],
    isMock: true,
  },
  {
    _id: "mock-ev-2",
    title: "HackECE 2026 — Embedded & IoT Hackathon",
    description:
      "24-hour hardware + firmware sprint using ARM Cortex-M boards and wireless sensor nodes.",
    date: "2026-12-19T00:00:00.000Z",
    time: "09:00 AM",
    venue: "ECE Innovation Lab (Room 234)",
    priority: "High",
    category: "Hackathon",
    attendees: [],
    isMock: true,
  },
  {
    _id: "mock-ev-3",
    title: "IEEE Signal Processing & Neural Networks Workshop",
    description:
      "Hands-on workshop covering CNNs, backpropagation, and real-time DSP deployment.",
    date: "2026-12-22T00:00:00.000Z",
    time: "02:00 PM",
    venue: "Seminar Hall 326, ECE Block",
    priority: "Medium",
    category: "Workshop",
    attendees: [],
    isMock: true,
  },
  {
    _id: "mock-ev-4",
    title: "Alumni Career & Higher Studies Connect",
    description:
      "Interactive Q&A with ECE alumni working in VLSI, Telecom, and AI research.",
    date: "2026-12-27T00:00:00.000Z",
    time: "11:00 AM",
    venue: "Online / Hybrid",
    priority: "Low",
    category: "Career",
    attendees: [],
    isMock: true,
  },
];

const REGISTERED_EVENTS_KEY = "ic_student_registered_events";

function getStoredRegisteredEvents() {
  try {
    const raw = localStorage.getItem(REGISTERED_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function buildGoogleCalendarUrl(event) {
  const baseDate = new Date(event.date);
  const yyyy = baseDate.getUTCFullYear();
  const mm = String(baseDate.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(baseDate.getUTCDate()).padStart(2, "0");

  let hours = 9;
  let minutes = 0;
  const timeMatch = String(event.time || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (timeMatch) {
    hours = Number(timeMatch[1]);
    minutes = Number(timeMatch[2]);
    const meridiem = timeMatch[3]?.toUpperCase();
    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
  }

  const startHour = String(hours).padStart(2, "0");
  const startMin = String(minutes).padStart(2, "0");
  const endDateObj = new Date(Date.UTC(yyyy, baseDate.getUTCMonth(), baseDate.getUTCDate(), hours + 1, minutes));
  const endY = endDateObj.getUTCFullYear();
  const endM = String(endDateObj.getUTCMonth() + 1).padStart(2, "0");
  const endD = String(endDateObj.getUTCDate()).padStart(2, "0");
  const endH = String(endDateObj.getUTCHours()).padStart(2, "0");
  const endMin = String(endDateObj.getUTCMinutes()).padStart(2, "0");

  const dates = `${yyyy}${mm}${dd}T${startHour}${startMin}00/${endY}${endM}${endD}T${endH}${endMin}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title || "Campus Event",
    dates,
    details: event.description || "",
    location: event.venue || "Campus",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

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
      .then(({ data }) => {
        const apiEvents = Array.isArray(data) ? data : [];
        const storedIds = new Set(getStoredRegisteredEvents());
        const mergedMock = MOCK_EVENTS.map((ev) => ({
          ...ev,
          attendees: storedIds.has(ev._id) ? [user?.id || "self"] : [],
        }));
        setEvents([...apiEvents, ...mergedMock]);
      })
      .catch(() => {
        const storedIds = new Set(getStoredRegisteredEvents());
        setEvents(
          MOCK_EVENTS.map((ev) => ({
            ...ev,
            attendees: storedIds.has(ev._id) ? [user?.id || "self"] : [],
          }))
        );
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const register = async (event) => {
    setRegisteringId(event._id);
    try {
      if (event.isMock) {
        const next = Array.from(
          new Set([...getStoredRegisteredEvents(), event._id])
        );
        localStorage.setItem(REGISTERED_EVENTS_KEY, JSON.stringify(next));
      } else {
        await eventService.register(event._id);
        await eventService
          .updateEngagement(event._id, { calendarAccepted: true })
          .catch(() => {});
      }

      const gcalUrl = buildGoogleCalendarUrl(event);
      window.open(gcalUrl, "_blank", "noopener,noreferrer");

      setNotice({
        type: "success",
        text: `Registered for "${event.title}" and added to Google Calendar.`,
        calendarUrl: gcalUrl,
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
      if (event.isMock) {
        const dt = new Date(event.date)
          .toISOString()
          .replace(/[-:]/g, "")
          .split(".")[0];
        const ics = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "BEGIN:VEVENT",
          `SUMMARY:${event.title}`,
          `DESCRIPTION:${event.description || ""}`,
          `LOCATION:${event.venue || "Campus"}`,
          `DTSTART:${dt}Z`,
          "END:VEVENT",
          "END:VCALENDAR",
        ].join("\r\n");
        const url = window.URL.createObjectURL(
          new Blob([ics], { type: "text/calendar" })
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = `${event.title.replace(/[^a-z0-9]/gi, "_")}.ics`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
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
      }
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
    e.attendees?.some((a) => String(a?._id || a) === String(user?.id || "self"));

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
            <span>
              {notice.text}
              {notice.calendarUrl && (
                <>
                  {" "}
                  <a
                    href={notice.calendarUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold underline"
                  >
                    Open Google Calendar
                  </a>
                </>
              )}
            </span>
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
                        <p className="line-clamp-2 text-xs text-muted">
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
