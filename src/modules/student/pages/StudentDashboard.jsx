import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  ClipboardList,
  BookOpen,
  ArrowRight,
  Star,
  Zap,
  ChevronRight,
  Clock,
  Users,
  Bell,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
} from "lucide-react";
import { motion } from "framer-motion";
import { StudentLayout } from "../layouts/StudentLayout";
import { studentService } from "../services/studentService";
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

const quickActions = [
  {
    label: "Courses",
    icon: BookOpen,
    to: "/student/courses",
    color: "from-blue-500 to-blue-600",
    bg: "bg-blue-50",
    text: "text-blue-600",
  },
  {
    label: "Attendance",
    icon: CheckCircle2,
    to: "/student/attendance",
    color: "from-emerald-500 to-green-600",
    bg: "bg-emerald-50",
    text: "text-emerald-600",
  },
  {
    label: "Assignments",
    icon: ClipboardList,
    to: "/student/assignments",
    color: "from-amber-500 to-orange-500",
    bg: "bg-amber-50",
    text: "text-amber-600",
  },
  {
    label: "Events",
    icon: Calendar,
    to: "/student/events",
    color: "from-violet-500 to-purple-600",
    bg: "bg-violet-50",
    text: "text-violet-600",
  },
];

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
      label: "Upcoming Events",
      value: stats.upcomingEvents,
      icon: Calendar,
      to: "/student/events",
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
      sub: `${stats.voiceNotifications} unread alerts`,
      icon: Bell,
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
        {/* Hero Banner */}
        <motion.div
          {...fadeUp(0)}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 p-6 text-white shadow-lg sm:p-8"
        >
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="absolute -right-4 top-10 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute bottom-0 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-white/5" />

          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-blue-100">{greeting}</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">
                {firstName}
              </h1>
              <p className="mt-2 text-sm text-blue-100">
                You have{" "}
                <span className="font-semibold text-white">
                  {stats.assignmentDeadlines} pending assignments
                </span>{" "}
                and{" "}
                <span className="font-semibold text-white">
                  {lowAttendanceSubjects.length} subjects below 85% attendance
                </span>
                .
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/student/attendance"
                className="flex h-16 min-w-16 flex-col items-center justify-center rounded-2xl border border-white/30 bg-white/20 px-3 backdrop-blur-sm transition-colors hover:bg-white/30"
              >
                <span className="text-2xl font-bold">
                  {stats.attendanceRate ?? "—"}
                  {stats.attendanceRate !== null ? "%" : ""}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-blue-100">
                  Attendance
                </span>
              </Link>
              <Link
                to="/student/courses"
                className="flex h-16 min-w-16 flex-col items-center justify-center rounded-2xl border border-white/30 bg-white/20 px-3 backdrop-blur-sm transition-colors hover:bg-white/30"
              >
                <span className="text-2xl font-bold">
                  {stats.enrolledCourses}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-blue-100">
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
                Weekly Class Timetable
              </h2>
              <p className="text-xs text-gray-500">
                9:00 AM – 4:20 PM · 55-minute periods with Morning Break & Lunch
              </p>
            </div>
            <span className="self-start rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {todayShort === "Sun" || todayShort === "Sat"
                ? "Weekend"
                : `Today: ${todayShort}`}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="w-16 border border-gray-200 px-2 py-2.5 text-left font-semibold text-gray-700">
                    Day
                  </th>
                  {TIMETABLE_COLUMNS.map((col) =>
                    col.type === "break" ? (
                      <th
                        key={col.id}
                        className="w-20 border border-gray-200 bg-amber-50/80 px-2 py-2.5 text-center font-semibold text-amber-800"
                      >
                        <div>{col.title}</div>
                        <div className="text-[10px] font-normal text-amber-700">
                          {col.label}
                        </div>
                      </th>
                    ) : (
                      <th
                        key={col.id}
                        className="border border-gray-200 px-2 py-2.5 text-center font-semibold text-gray-700"
                      >
                        <div>{col.label}</div>
                        <div className="text-[10px] font-normal text-gray-400">
                          55 min
                        </div>
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {TIMETABLE_ROWS.map((row) => {
                  const isToday = row.day === todayShort;
                  return (
                    <tr
                      key={row.day}
                      className={isToday ? "bg-blue-50/30" : "bg-white"}
                    >
                      <td
                        className={`border border-gray-200 px-2.5 py-3 font-semibold ${
                          isToday ? "text-blue-700" : "text-gray-800"
                        }`}
                      >
                        {row.day}
                      </td>
                      {TIMETABLE_COLUMNS.map((col) => {
                        if (col.type === "break") {
                          return (
                            <td
                              key={col.id}
                              className="border border-gray-200 bg-amber-50/40 px-1.5 py-2 text-center text-[11px] font-medium text-amber-700"
                            >
                              {col.title}
                            </td>
                          );
                        }
                        const slot = row.slots[col.id];
                        if (!slot) {
                          return (
                            <td
                              key={col.id}
                              className="border border-gray-200 px-2 py-2 text-center text-gray-300"
                            >
                              —
                            </td>
                          );
                        }
                        return (
                          <td
                            key={col.id}
                            className="border border-gray-200 px-2 py-2 align-top"
                          >
                            <p className="font-mono text-[11px] font-bold text-blue-700">
                              {slot.code}
                            </p>
                            <p className="mt-0.5 line-clamp-1 font-medium text-gray-800">
                              {slot.name}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {slot.room}
                            </p>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Attendance < 85% Summary + Quick Actions + Upcoming Assignments */}
        <div className="grid gap-6 lg:grid-cols-4">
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

          {/* Quick Actions + Events CTA */}
          <motion.div {...fadeUp(0.22)} className="space-y-4 lg:col-span-1">
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-gray-800">
                <Zap className="h-4 w-4 text-amber-500" /> Quick Actions
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action) => (
                  <motion.div
                    key={action.label}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Link
                      to={action.to}
                      className={`flex flex-col items-center justify-center gap-2 rounded-xl ${action.bg} p-4 text-center transition-all hover:shadow-md`}
                    >
                      <div
                        className={`rounded-lg bg-gradient-to-br ${action.color} p-2.5 shadow-sm`}
                      >
                        <action.icon className="h-5 w-5 text-white" />
                      </div>
                      <span className={`text-xs font-semibold ${action.text}`}>
                        {action.label}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>

            <Link
              to="/student/events"
              className="flex items-center justify-between rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 p-4 text-white shadow-md transition-shadow hover:shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20">
                  <Star className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold">Campus Events</p>
                  <p className="text-xs text-violet-200">
                    {stats.upcomingEvents} upcoming
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-white/80" />
            </Link>
          </motion.div>

          {/* Upcoming Assignments */}
          <motion.div {...fadeUp(0.25)} className="lg:col-span-1">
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
          </motion.div>
        </div>
      </div>
    </StudentLayout>
  );
}
