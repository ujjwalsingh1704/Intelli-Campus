import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  ClipboardList,
  BookOpen,
  ArrowRight,
  Star,
  ChevronRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
  Download,
  FileText,
} from "lucide-react";
import { motion } from "framer-motion";
import { StudentLayout } from "../layouts/StudentLayout";
import { studentService } from "../services/studentService";
import { timetableService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";
import {
  MOCK_DASHBOARD_STATS,
  MOCK_SUBJECT_ATTENDANCE,
  TIMETABLE_COLUMNS,
  TIMETABLE_ROWS,
  classesNeededForTarget,
} from "../data/studentMockData";

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay },
});

function getDueBadge(dueDate) {
  const diffDays = Math.ceil(
    (new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays <= 0) return { label: "Due today", cls: "bg-rose-50 text-rose-700" };
  if (diffDays <= 2) return { label: `In ${diffDays}d`, cls: "bg-amber-50 text-amber-700" };
  return {
    label: new Date(dueDate).toLocaleDateString(),
    cls: "bg-gray-100 text-gray-600",
  };
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(MOCK_DASHBOARD_STATS);
  const [subjectAttendance, setSubjectAttendance] = useState(
    MOCK_SUBJECT_ATTENDANCE
  );
  const [uploadedTimetable, setUploadedTimetable] = useState(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");

  useEffect(() => {
    let activeBlobUrl = "";
    timetableService
      .getAll()
      .then(({ data }) => {
        const tt = Array.isArray(data) ? data.find((t) => t.targetRole === "student") : null;
        if (!tt) {
          setUploadedTimetable(null);
          setPdfPreviewUrl("");
          return;
        }
        setUploadedTimetable(tt);
        if (!tt.grid?.rows?.length) {
          timetableService
            .downloadDocument(tt._id)
            .then((res) => {
              activeBlobUrl = window.URL.createObjectURL(
                new Blob([res.data], { type: tt.documentMimeType || "application/pdf" })
              );
              setPdfPreviewUrl(activeBlobUrl);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      if (activeBlobUrl) window.URL.revokeObjectURL(activeBlobUrl);
    };
  }, []);

  useEffect(() => {
    studentService
      .getDashboard()
      .then(({ data }) => {
        if (!data) return;
        setStats((current) => ({
          ...current,
          upcomingEvents: data.upcomingEvents || current.upcomingEvents,
          assignmentDeadlines:
            data.assignmentDeadlines || current.assignmentDeadlines,
          activeReminders: data.activeReminders || current.activeReminders,
          voiceNotifications:
            data.voiceNotifications || current.voiceNotifications,
          attendanceRate: data.attendanceRate ?? current.attendanceRate,
          enrolledCourses: data.enrolledCourses || current.enrolledCourses,
          attendancePrediction:
            data.attendancePrediction?.predictedAttendance14Days != null
              ? data.attendancePrediction
              : current.attendancePrediction,
          upcomingAssignments:
            Array.isArray(data.upcomingAssignments) &&
            data.upcomingAssignments.length > 0
              ? data.upcomingAssignments
              : current.upcomingAssignments,
        }));
      })
      .catch(() => {});

    studentService
      .getMyAttendance()
      .then(({ data }) => {
        if (!Array.isArray(data) || data.length === 0) return;
        const grouped = new Map();
        for (const r of data) {
          const id = String(r.courseId?._id || r.courseId || "unknown");
          if (!grouped.has(id)) {
            grouped.set(id, {
              id,
              code: r.courseId?.code || "COURSE",
              title: r.courseId?.title || "Enrolled Course",
              attended: 0,
              total: 0,
            });
          }
          const item = grouped.get(id);
          item.total += 1;
          if (r.status === "present") item.attended += 1;
        }
        setSubjectAttendance(
          Array.from(grouped.values()).map((s) => ({
            ...s,
            rate: s.total > 0 ? Math.round((s.attended / s.total) * 100) : 0,
          }))
        );
      })
      .catch(() => {});
  }, []);

  const lowAttendanceSubjects = useMemo(
    () => subjectAttendance.filter((s) => s.rate < 85),
    [subjectAttendance]
  );

  const firstName = user?.name?.split(" ")[0] || "Student";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][
    new Date().getDay()
  ];

  const statCards = [
    {
      label: "Exam & Class Notices",
      value: stats.upcomingEvents,
      icon: Calendar,
      to: "/student/announcements",
      gradient: "from-blue-500 to-indigo-500",
      light: "bg-blue-50 text-blue-600",
    },
    {
      label: "Assignments Due",
      value: stats.assignmentDeadlines,
      icon: ClipboardList,
      to: "/student/assignments",
      gradient: "from-amber-400 to-orange-500",
      light: "bg-amber-50 text-amber-600",
    },
    {
      label: "Enrolled Courses",
      value: stats.enrolledCourses,
      icon: BookOpen,
      to: "/student/courses",
      gradient: "from-rose-500 to-pink-600",
      light: "bg-rose-50 text-rose-600",
    },
    {
      label: "Below 85% Attendance",
      value: lowAttendanceSubjects.length,
      sub: "Subjects needing recovery",
      icon: AlertTriangle,
      to: "/student/attendance",
      gradient: "from-emerald-500 to-teal-600",
      light:
        lowAttendanceSubjects.length > 0
          ? "bg-rose-50 text-rose-600"
          : "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <StudentLayout title="Dashboard">
      <div className="mx-auto max-w-7xl space-y-6 pb-10">
        {/* Header Banner */}
        <motion.div
          {...fadeUp(0)}
          className="rounded-lg border-b-2 border-[#C89B2B] bg-[#0B2C5D] p-6 text-white shadow-sm"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300">
                <span>{greeting}</span>
                <span>·</span>
                <span>VII Semester · ECE</span>
                {user?.studentId && (
                  <>
                    <span>·</span>
                    <span className="font-mono text-slate-200">
                      {user.studentId}
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {user?.name || firstName}
              </h1>
              <p className="text-sm text-slate-300">
                Class Teacher:{" "}
                <span className="font-medium text-white">
                  Dr. Harshavardhana M N
                </span>{" "}
                ·{" "}
                <span className="font-medium text-amber-300">
                  {stats.assignmentDeadlines} pending{" "}
                  {stats.assignmentDeadlines === 1
                    ? "assignment"
                    : "assignments"}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/student/academics"
                className="flex h-16 min-w-20 flex-col items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <span className="text-xl font-bold">8.42</span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-300">
                  CGPA
                </span>
              </Link>
              <Link
                to="/student/courses"
                className="flex h-16 min-w-20 flex-col items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <span className="text-xl font-bold">
                  {stats.enrolledCourses}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-300">
                  Courses
                </span>
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card, i) => (
            <motion.div
              key={card.label}
              {...fadeUp(i * 0.05)}
              whileHover={{
                y: -3,
                boxShadow: "0 12px 28px -8px rgba(0,0,0,0.12)",
              }}
            >
              <Link
                to={card.to}
                className="relative block overflow-hidden rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-colors hover:border-blue-200"
              >
                <div className={`inline-flex rounded-xl p-2.5 ${card.light}`}>
                  <card.icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-3xl font-bold text-gray-900">
                  {card.value}
                </p>
                <p className="mt-0.5 text-sm text-gray-500">{card.label}</p>
                {card.sub && (
                  <p className="mt-1 text-xs text-gray-400">{card.sub}</p>
                )}
                <div
                  className={`absolute bottom-0 right-0 h-20 w-20 rounded-tl-full bg-gradient-to-br ${card.gradient} opacity-5`}
                />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Classic Weekly Timetable Grid (9:00 AM – 4:20 PM, 55-min classes + Break columns) */}
        <motion.div
          {...fadeUp(0.14)}
          className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-gray-800">
                <CalendarClock className="h-4 w-4 text-blue-600" />
                {uploadedTimetable?.title || "Weekly Class Timetable"}
              </h2>
              <p className="text-xs text-gray-500">
                {uploadedTimetable
                  ? uploadedTimetable.subtitle ||
                    `Official Student Timetable (${uploadedTimetable.documentName})`
                  : "NMIT ECE · VII (C) Semester · 9:00 AM – 4:15 PM · 55-minute periods with Break & Lunch"}
              </p>
            </div>
            <div className="flex items-center gap-2 self-start">
              {uploadedTimetable && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const { data } = await timetableService.downloadDocument(
                        uploadedTimetable._id
                      );
                      const url = window.URL.createObjectURL(
                        new Blob([data], { type: uploadedTimetable.documentMimeType || "application/pdf" })
                      );
                      window.open(url, "_blank", "noopener,noreferrer");
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  View Timetable
                </button>
              )}
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                {todayShort === "Sun"
                  ? "Sunday"
                  : `Today: ${todayShort}`}
              </span>
            </div>
          </div>

          {uploadedTimetable?.grid?.columns?.length > 0 &&
          uploadedTimetable?.grid?.rows?.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-slate-300">
              <table className="w-full min-w-[920px] border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    {uploadedTimetable.grid.columns.map((col, idx) => (
                      <th
                        key={idx}
                        className="border border-slate-700 px-2.5 py-3 text-left font-semibold text-slate-100"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {uploadedTimetable.grid.rows.map((row, rowIdx) => {
                    const firstCell = String(row[0] || "");
                    const isToday = firstCell
                      .toLowerCase()
                      .startsWith(todayShort.toLowerCase());
                    return (
                      <tr
                        key={rowIdx}
                        className={
                          isToday
                            ? "bg-blue-50/70"
                            : rowIdx % 2 === 0
                              ? "bg-white"
                              : "bg-slate-100/80"
                        }
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`border border-slate-300 px-2.5 py-2.5 align-top ${
                              cIdx === 0
                                ? isToday
                                  ? "bg-blue-700 font-bold text-white"
                                  : "bg-slate-200/80 font-bold text-slate-800"
                                : "text-slate-700"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : uploadedTimetable && pdfPreviewUrl ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-blue-900">
                <span className="flex items-center gap-1.5 font-medium">
                  <FileText className="h-4 w-4 text-blue-600" />
                  {uploadedTimetable.documentName} ({uploadedTimetable.documentSize})
                </span>
              </div>
              {uploadedTimetable.documentMimeType?.startsWith("image/") ? (
                <img
                  src={pdfPreviewUrl}
                  alt={uploadedTimetable.title || "Student Timetable"}
                  className="max-h-[520px] w-full rounded-lg border border-slate-300 object-contain bg-white"
                />
              ) : (
                <iframe
                  src={pdfPreviewUrl}
                  title={uploadedTimetable.title || "Student Timetable"}
                  className="h-[460px] w-full rounded-lg border border-slate-300"
                />
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line bg-surface p-8 text-center text-sm text-muted">
              No timetable published by Admin yet.
            </div>
          )}
        </motion.div>

        {/* Attendance < 85% Summary + Upcoming Assignments */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Attendance < 85% Summary */}
          <motion.div
            {...fadeUp(0.18)}
            className="flex flex-col justify-between rounded-xl border border-gray-100 bg-white p-5 shadow-sm lg:col-span-2"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-semibold text-gray-800">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  Attendance Below 85%
                </h2>
                <Link
                  to="/student/attendance"
                  className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                >
                  Full attendance <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Subjects currently under the 85% attendance threshold
              </p>

              {lowAttendanceSubjects.length === 0 ? (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>
                    All subjects are at or above 85% attendance. Great job!
                  </span>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {lowAttendanceSubjects.map((s) => {
                    const needed = classesNeededForTarget(
                      s.attended,
                      s.total,
                      85
                    );
                    return (
                      <div
                        key={s.id}
                        className="rounded-lg border border-rose-200 bg-rose-50/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-rose-700">
                              {s.code}
                            </span>
                            <span className="ml-2 text-sm font-semibold text-gray-800">
                              {s.title}
                            </span>
                          </div>
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                            {s.rate}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rose-200/70">
                          <div
                            className="h-full rounded-full bg-rose-600"
                            style={{ width: `${s.rate}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-xs text-gray-600">
                          <span>
                            {s.attended}/{s.total} classes attended
                          </span>
                          <span className="font-medium text-rose-700">
                            Attend next {needed}{" "}
                            {needed === 1 ? "class" : "classes"} for 85%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>

          {/* Upcoming Assignments + Events CTA */}
          <motion.div {...fadeUp(0.22)} className="space-y-4 lg:col-span-1">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-gray-800">
                  <ClipboardList className="h-4 w-4 text-blue-500" /> Deadlines
                </h2>
                <Link
                  to="/student/assignments"
                  className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                >
                  View all <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="space-y-3">
                {stats.upcomingAssignments.map((a) => {
                  const badge = getDueBadge(a.dueDate);
                  return (
                    <Link
                      key={a._id || a.title}
                      to="/student/assignments"
                      className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm transition-colors hover:border-blue-200"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {a.title}
                        </p>
                        <p className="truncate text-xs text-gray-400">
                          {a.course}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <Link
              to="/student/announcements"
              className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 text-gray-800 shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
                  <Star className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Announcements</p>
                  <p className="text-xs text-gray-500">
                    Exams, lab exams &amp; SEE
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </Link>
          </motion.div>
        </div>
      </div>
    </StudentLayout>
  );
}
