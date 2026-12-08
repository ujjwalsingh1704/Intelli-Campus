import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  CalendarDays,
  XCircle,
} from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge } from "../../../shared/components/Badge";
import { studentService } from "../services/studentService";
import {
  MOCK_SUBJECT_ATTENDANCE,
  MOCK_RECENT_ATTENDANCE,
  classesNeededForTarget,
} from "../data/studentMockData";

const TARGET_PCT = 85;

function formatDateDDMMYYYY(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || "—");
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function StudentAttendance() {
  const [liveRecords, setLiveRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selectedCourseCode, setSelectedCourseCode] = useState(null);

  useEffect(() => {
    studentService
      .getMyAttendance()
      .then(({ data }) => setLiveRecords(Array.isArray(data) ? data : []))
      .catch(() => setLiveRecords([]))
      .finally(() => setLoading(false));
  }, []);

  const usingMock = !loading && liveRecords.length === 0;

  const subjects = useMemo(() => {
    if (liveRecords.length === 0) return MOCK_SUBJECT_ATTENDANCE;

    const grouped = new Map();
    for (const r of liveRecords) {
      const id = String(r.courseId?._id || r.courseId || "unknown");
      if (!grouped.has(id)) {
        grouped.set(id, {
          id,
          code: r.courseId?.code || "COURSE",
          title: r.courseId?.title || "Enrolled Course",
          instructor: "Assigned Faculty",
          attended: 0,
          total: 0,
        });
      }
      const item = grouped.get(id);
      item.total += 1;
      if (r.status === "present") item.attended += 1;
    }

    return Array.from(grouped.values()).map((s) => ({
      ...s,
      rate: s.total > 0 ? Math.round((s.attended / s.total) * 100) : 0,
    }));
  }, [liveRecords]);

  const serialLogs = useMemo(() => {
    if (liveRecords.length === 0) return MOCK_RECENT_ATTENDANCE;
    return liveRecords.map((r) => ({
      id: r._id,
      courseCode: r.courseId?.code || "COURSE",
      subjectName: r.courseId?.title || "Enrolled Course",
      date: formatDateDDMMYYYY(r.date),
      timeSlot: r.timeSlot || "9:00 AM - 9:55 AM",
      status: r.status,
    }));
  }, [liveRecords]);

  const filteredLogs = useMemo(() => {
    if (!selectedCourseCode) return serialLogs;
    return serialLogs.filter(
      (log) =>
        String(log.courseCode).toUpperCase() ===
        String(selectedCourseCode).toUpperCase()
    );
  }, [serialLogs, selectedCourseCode]);

  const presentLogs = useMemo(
    () => filteredLogs.filter((l) => l.status === "present"),
    [filteredLogs]
  );

  const absentLogs = useMemo(
    () => filteredLogs.filter((l) => l.status !== "present"),
    [filteredLogs]
  );

  const overall = useMemo(() => {
    const attended = subjects.reduce((sum, s) => sum + s.attended, 0);
    const total = subjects.reduce((sum, s) => sum + s.total, 0);
    const rate = total > 0 ? Math.round((attended / total) * 100) : 0;
    const belowTarget = subjects.filter((s) => s.rate < TARGET_PCT).length;
    return { attended, total, rate, belowTarget };
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    if (filter === "below") return subjects.filter((s) => s.rate < TARGET_PCT);
    if (filter === "safe") return subjects.filter((s) => s.rate >= TARGET_PCT);
    return subjects;
  }, [subjects, filter]);

  return (
    <StudentLayout title="Attendance">
      <div className="mx-auto max-w-6xl space-y-6 pb-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Attendance Tracker"
            description="Click any subject to inspect its serial Present & Absent records side by side."
          />
          {usingMock && (
            <span className="self-start rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              Previewing mock attendance data
            </span>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card padding="md" className="flex items-center gap-3">
            <div
              className={`rounded-lg p-2.5 ${
                overall.rate < TARGET_PCT
                  ? "bg-rose-50 text-rose-600"
                  : "bg-emerald-50 text-emerald-600"
              }`}
            >
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{overall.rate}%</p>
              <p className="text-xs text-muted">
                Overall ({overall.attended}/{overall.total} classes)
              </p>
            </div>
          </Card>

          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">
                {overall.belowTarget}
              </p>
              <p className="text-xs text-muted">Subjects below 85%</p>
            </div>
          </Card>

          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{subjects.length}</p>
              <p className="text-xs text-muted">Tracked Subjects</p>
            </div>
          </Card>
        </div>

        {overall.belowTarget > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">
                {overall.belowTarget}{" "}
                {overall.belowTarget === 1 ? "subject is" : "subjects are"}{" "}
                below the 85% minimum attendance requirement.
              </p>
              <p className="text-xs text-rose-700">
                Click a subject card below to filter its serial Present & Absent
                sessions.
              </p>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `All Subjects (${subjects.length})` },
              {
                id: "below",
                label: `Below 85% (${overall.belowTarget})`,
              },
              {
                id: "safe",
                label: `On Track ≥ 85% (${subjects.length - overall.belowTarget})`,
              },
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

          {selectedCourseCode && (
            <button
              type="button"
              onClick={() => setSelectedCourseCode(null)}
              className="rounded-md border border-line bg-card px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface"
            >
              Showing {selectedCourseCode} · Show All
            </button>
          )}
        </div>

        {/* Subject Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSubjects.map((s) => {
            const isLow = s.rate < TARGET_PCT;
            const isSelected = selectedCourseCode === s.code;
            const needed = classesNeededForTarget(
              s.attended,
              s.total,
              TARGET_PCT
            );

            return (
              <Card
                key={s.id}
                padding="md"
                onClick={() =>
                  setSelectedCourseCode((prev) =>
                    prev === s.code ? null : s.code
                  )
                }
                className={`cursor-pointer space-y-3 transition-all hover:shadow-md ${
                  isSelected
                    ? "ring-2 ring-primary"
                    : isLow
                      ? "border-rose-200 bg-rose-50/30"
                      : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                      {s.code}
                    </span>
                    <h3 className="mt-1.5 font-semibold text-ink">{s.title}</h3>
                    <p className="text-xs text-muted">{s.instructor}</p>
                  </div>
                  <Badge variant={isLow ? "danger" : "success"}>
                    {s.rate}%
                  </Badge>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-muted">
                    <span>
                      Attended: <strong className="text-ink">{s.attended}</strong>{" "}
                      / {s.total}
                    </span>
                    <span>Target: 85%</span>
                  </div>
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isLow ? "bg-rose-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${s.rate}%` }}
                    />
                  </div>
                </div>

                <div
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    isLow
                      ? "bg-rose-100/70 text-rose-800"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {isLow ? (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Attend next <strong>{needed}</strong>{" "}
                        {needed === 1 ? "class" : "classes"} to reach 85%
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Safe — above 85% requirement</span>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Horizontal Present (Left) & Absent (Right, Red) Serial Tables */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Present Side */}
          <Card padding="none" className="overflow-hidden border-emerald-200">
            <div className="flex items-center justify-between border-b border-emerald-200 bg-emerald-50 px-4 py-3">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <h2 className="text-sm font-semibold">
                  Present Sessions ({presentLogs.length})
                </h2>
              </div>
              {selectedCourseCode && (
                <span className="font-mono text-xs font-bold text-emerald-700">
                  {selectedCourseCode}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface text-muted">
                    <th className="px-3 py-2.5 font-semibold">#</th>
                    <th className="px-3 py-2.5 font-semibold">
                      Course No. & Subject
                    </th>
                    <th className="px-3 py-2.5 font-semibold">Date</th>
                    <th className="px-3 py-2.5 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {presentLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-6 text-center text-muted"
                      >
                        No present records found.
                      </td>
                    </tr>
                  ) : (
                    presentLogs.map((log, idx) => (
                      <tr key={log.id} className="hover:bg-emerald-50/40">
                        <td className="px-3 py-2.5 font-medium text-muted">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-mono font-bold text-emerald-700">
                            {log.courseCode}
                          </span>{" "}
                          <span className="font-medium text-ink">
                            · {log.subjectName}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-ink">
                          {log.date}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                          {log.timeSlot}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Absent Side (Red) */}
          <Card padding="none" className="overflow-hidden border-rose-300">
            <div className="flex items-center justify-between border-b border-rose-200 bg-rose-50 px-4 py-3">
              <div className="flex items-center gap-2 text-rose-800">
                <XCircle className="h-4 w-4 text-rose-600" />
                <h2 className="text-sm font-semibold">
                  Absent Sessions ({absentLogs.length})
                </h2>
              </div>
              {selectedCourseCode && (
                <span className="font-mono text-xs font-bold text-rose-700">
                  {selectedCourseCode}
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-rose-200 bg-rose-50/60 text-rose-700">
                    <th className="px-3 py-2.5 font-semibold">#</th>
                    <th className="px-3 py-2.5 font-semibold">
                      Course No. & Subject
                    </th>
                    <th className="px-3 py-2.5 font-semibold">Date</th>
                    <th className="px-3 py-2.5 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100 bg-rose-50/20">
                  {absentLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-6 text-center text-muted"
                      >
                        No absent records!
                      </td>
                    </tr>
                  ) : (
                    absentLogs.map((log, idx) => (
                      <tr
                        key={log.id}
                        className="text-rose-800 hover:bg-rose-50"
                      >
                        <td className="px-3 py-2.5 font-semibold text-rose-600">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-mono font-bold text-rose-700">
                            {log.courseCode}
                          </span>{" "}
                          <span className="font-medium text-rose-900">
                            · {log.subjectName}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 font-medium text-rose-700">
                          {log.date}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-rose-600">
                          {log.timeSlot}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </StudentLayout>
  );
}
