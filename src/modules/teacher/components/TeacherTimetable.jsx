import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, Users, BellRing, Download, FileText } from "lucide-react";
import { timetableService } from "../../../shared/services/campusService";

const DAYS = [
  { key: 1, label: "Mon" },
  { key: 2, label: "Tue" },
  { key: 3, label: "Wed" },
  { key: 4, label: "Thu" },
  { key: 5, label: "Fri" },
  { key: 6, label: "Sat" },
];

const DAY_TOKENS = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

function parseSchedule(scheduleStr) {
  if (!scheduleStr) return { days: [], timeLabel: "TBD", hour: null, minute: null };
  const text = String(scheduleStr).trim();
  const timeMatch = text.match(/(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i);
  const timeLabel = timeMatch ? timeMatch[1].toUpperCase() : text;

  let hour = null;
  let minute = null;
  if (timeMatch) {
    const parts = timeMatch[1].match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (parts) {
      hour = Number(parts[1]);
      minute = Number(parts[2]);
      const mer = parts[3]?.toUpperCase();
      if (mer === "PM" && hour < 12) hour += 12;
      if (mer === "AM" && hour === 12) hour = 0;
    }
  }

  if (/daily|every\s*day/i.test(text)) {
    return { days: [1, 2, 3, 4, 5, 6], timeLabel, hour, minute };
  }

  const days = [];
  for (const tok of text.toLowerCase().split(/[\s/,&-]+/)) {
    if (DAY_TOKENS[tok] !== undefined && !days.includes(DAY_TOKENS[tok])) {
      days.push(DAY_TOKENS[tok]);
    }
  }

  return { days, timeLabel, hour, minute };
}

export function TeacherTimetable({ classes = [], uploadedTimetable = null }) {
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");

  useEffect(() => {
    let activeBlobUrl = "";
    if (uploadedTimetable?._id && !uploadedTimetable.grid?.rows?.length) {
      timetableService
        .downloadDocument(uploadedTimetable._id)
        .then((res) => {
          activeBlobUrl = window.URL.createObjectURL(
            new Blob([res.data], { type: uploadedTimetable.documentMimeType || "application/pdf" })
          );
          setPdfPreviewUrl(activeBlobUrl);
        })
        .catch(() => {});
    } else {
      setPdfPreviewUrl("");
    }
    return () => {
      if (activeBlobUrl) window.URL.revokeObjectURL(activeBlobUrl);
    };
  }, [uploadedTimetable?._id, uploadedTimetable?.grid?.rows?.length]);

  const now = new Date();
  const todayIndex = now.getDay();

  // Compute any classes starting within the next 60 minutes today
  const upcomingWithinHour = [];
  const byDay = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

  for (const cls of classes) {
    const parsed = parseSchedule(cls.schedule);
    for (const d of parsed.days) {
      if (byDay[d]) {
        byDay[d].push({ ...cls, timeLabel: parsed.timeLabel, hour: parsed.hour, minute: parsed.minute });
      }
    }
    if (parsed.days.includes(todayIndex) && parsed.hour !== null) {
      const start = new Date(now);
      start.setHours(parsed.hour, parsed.minute, 0, 0);
      const diffMins = Math.round((start.getTime() - now.getTime()) / 60000);
      if (diffMins >= 1 && diffMins <= 60) {
        upcomingWithinHour.push({ ...cls, diffMins, timeLabel: parsed.timeLabel });
      }
    }
  }

  // Merge subjects extracted from Admin-uploaded Teacher Timetable
  const extractedDays = uploadedTimetable?.dailySchedule || [];
  for (const dayObj of extractedDays) {
    const dKey = dayObj.dayKey;
    if (!byDay[dKey]) continue;
    (dayObj.slots || []).forEach((s, idx) => {
      const item = {
        _id: `tt-${dKey}-${idx}`,
        code: s.code,
        title: s.title,
        room: s.room || "ECE Block",
        timeLabel: s.timeLabel,
        hour: s.hour,
        minute: s.minute,
        fromTimetable: true,
      };
      byDay[dKey].push(item);
      if (dKey === todayIndex && s.hour != null && s.hour < 24) {
        const start = new Date(now);
        start.setHours(s.hour, s.minute || 0, 0, 0);
        const diffMins = Math.round((start.getTime() - now.getTime()) / 60000);
        if (diffMins >= 1 && diffMins <= 60) {
          upcomingWithinHour.push({ ...item, diffMins });
        }
      }
    });
  }

  for (const d of Object.keys(byDay)) {
    byDay[d].sort((a, b) => ((a.hour ?? 99) * 60 + (a.minute ?? 0)) - ((b.hour ?? 99) * 60 + (b.minute ?? 0)));
  }

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-indigo-600" />
            Weekly Class Timetable
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Your weekly teaching schedule with automatic 1-hour-prior class notifications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {uploadedTimetable && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const { data } = await timetableService.downloadDocument(uploadedTimetable._id);
                  const url = window.URL.createObjectURL(
                    new Blob([data], { type: uploadedTimetable.documentMimeType || "application/pdf" })
                  );
                  window.open(url, "_blank", "noopener,noreferrer");
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <Download className="h-3.5 w-3.5" />
              View Faculty Timetable
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
            <BellRing className="h-3.5 w-3.5" />
            1-Hour Prior Alerts Active
          </span>
        </div>
      </div>

      {uploadedTimetable && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-indigo-950 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-indigo-600" />
                {uploadedTimetable.title || "Official Class Teacher Timetable"}
              </p>
              <p className="text-xs text-indigo-800">
                {uploadedTimetable.subtitle || uploadedTimetable.documentName}
              </p>
            </div>
          </div>

          {uploadedTimetable.grid?.columns?.length > 0 && uploadedTimetable.grid?.rows?.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    {uploadedTimetable.grid.columns.map((col, idx) => (
                      <th key={idx} className="border border-slate-700 px-2.5 py-2 text-left font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {uploadedTimetable.grid.rows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`border border-slate-200 px-2.5 py-2 ${
                            cIdx === 0 ? "font-semibold text-slate-900 bg-slate-100" : "text-slate-700"
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : pdfPreviewUrl ? (
            uploadedTimetable.documentMimeType?.startsWith("image/") ? (
              <img
                src={pdfPreviewUrl}
                alt={uploadedTimetable.title || "Teacher Timetable"}
                className="max-h-[520px] w-full rounded-lg border border-indigo-200 bg-white object-contain"
              />
            ) : (
              <iframe
                src={pdfPreviewUrl}
                title={uploadedTimetable.title || "Teacher Timetable"}
                className="h-[420px] w-full rounded-lg border border-indigo-200 bg-white"
              />
            )
          ) : null}
        </div>
      )}

      {upcomingWithinHour.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
            <BellRing className="h-4 w-4 text-amber-600" />
            Upcoming Class Starting Within 1 Hour
          </p>
          {upcomingWithinHour.map((c) => (
            <p key={c._id} className="text-sm font-medium text-amber-900">
              <span className="font-bold">{c.code} — {c.title}</span> starts in{" "}
              <span className="font-bold">{c.diffMins} min</span> ({c.timeLabel} · {c.room || "Hall A"})
            </p>
          ))}
        </div>
      )}

      {classes.length === 0 && extractedDays.length === 0 ? (
        <div className="rounded-xl bg-gray-50 border border-gray-200 p-6 text-center text-sm text-gray-500">
          No courses assigned yet. Create a course in My Classes to populate your timetable.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {DAYS.map((day) => {
            const isToday = day.key === todayIndex;
            const slots = byDay[day.key] || [];
            return (
              <div
                key={day.key}
                className={`rounded-xl border p-3 space-y-2.5 ${
                  isToday ? "border-indigo-300 bg-indigo-50/40" : "border-gray-200 bg-gray-50/40"
                }`}
              >
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <span className={`text-xs font-bold uppercase tracking-wider ${isToday ? "text-indigo-700" : "text-gray-700"}`}>
                    {day.label}
                  </span>
                  {isToday && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Today
                    </span>
                  )}
                </div>

                {slots.length === 0 ? (
                  <p className="text-xs text-gray-400 py-3 text-center">No classes</p>
                ) : (
                  <div className="space-y-2">
                    {slots.map((slot) => (
                      <div
                        key={`${day.key}-${slot._id}`}
                        className="rounded-lg bg-white border border-gray-200 p-2.5 shadow-xs space-y-1"
                      >
                        <p className="text-xs font-bold text-indigo-700 font-mono">{slot.code}</p>
                        <p className="text-xs font-medium text-gray-900 line-clamp-2">{slot.title}</p>
                        <div className="flex items-center gap-1 text-[11px] text-gray-500">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>{slot.timeLabel}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 shrink-0" /> {slot.room || "Hall A"}
                          </span>
                          {slot.fromTimetable ? (
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 shrink-0">
                              Timetable
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5 shrink-0">
                              <Users className="h-3 w-3" /> {slot.studentsCount ?? 0}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
