import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen, ClipboardList, Users, Phone,
  ArrowRight, ChevronRight, Zap, TrendingUp,
  CheckCircle2, Clock, BarChart2, CalendarDays,
  PlusCircle, MessageSquare
} from "lucide-react";
import { motion } from "framer-motion";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { teacherService } from "../services/teacherService";
import { assignmentService, timetableService } from "../../../shared/services/campusService";
import api from "../../../shared/services/api";
import { useAuth } from "../../../context/AuthContext";
import { TeacherTimetable } from "../components/TeacherTimetable";

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay },
});

const quickActions = [
  { label: "My Classes", icon: BookOpen, to: "/teacher/classes", color: "from-blue-500 to-indigo-600", bg: "bg-blue-50", text: "text-blue-600" },
  { label: "Assignments", icon: ClipboardList, to: "/teacher/assignments", color: "from-amber-400 to-orange-500", bg: "bg-amber-50", text: "text-amber-600" },
  { label: "Students", icon: Users, to: "/teacher/students", color: "from-emerald-500 to-green-600", bg: "bg-emerald-50", text: "text-emerald-600" },
  { label: "Voice Agent", icon: Phone, to: "/teacher/voice-requests", color: "from-violet-500 to-purple-600", bg: "bg-violet-50", text: "text-violet-600" },
];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    upcomingClasses: 0,
    pendingAssignments: 0,
    studentCount: 0,
    voiceRequests: 0,
  });
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [uploadedTimetable, setUploadedTimetable] = useState(null);

  useEffect(() => {
    teacherService.getDashboard().then(({ data }) => setStats(data)).catch(() => {});
    api.get("/courses/teacher").then(({ data }) => setClasses(Array.isArray(data?.data) ? data.data : [])).catch(() => {});
    assignmentService.getAll().then(({ data }) => setAssignments(Array.isArray(data) ? data : [])).catch(() => {});
    timetableService
      .getAll()
      .then(({ data }) => {
        const tt = Array.isArray(data) ? data.find((t) => t.targetRole === "teacher") : null;
        if (tt) setUploadedTimetable(tt);
      })
      .catch(() => {});
    api.post("/teacher/check-class-reminders").catch(() => {});
  }, []);

  const firstName = user?.name?.split(" ")[0] || "Professor";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <TeacherLayout title="Dashboard">
      <div className="mx-auto max-w-7xl space-y-6 pb-10">

        {/* Header Banner */}
        <motion.div {...fadeUp(0)}
          className="rounded-lg border-b-2 border-[#C89B2B] bg-[#0B2C5D] p-6 text-white shadow-sm"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-amber-300 text-xs font-semibold uppercase tracking-wider">{greeting} · NMIT Faculty Portal</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">{firstName}</h1>
              <p className="mt-1 text-slate-200 text-sm">
                You have <span className="font-semibold text-white">{stats.upcomingClasses} classes</span> and <span className="font-semibold text-white">{stats.pendingAssignments} assignments</span> to review.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-20 flex-col items-center justify-center rounded-md bg-white/10 border border-white/15">
                <span className="text-xl font-bold">{stats.studentCount}</span>
                <span className="text-[10px] text-amber-200 font-medium uppercase tracking-wide">Students</span>
              </div>
              <div className="flex h-16 w-20 flex-col items-center justify-center rounded-md bg-white/10 border border-white/15">
                <span className="text-xl font-bold">{stats.upcomingClasses}</span>
                <span className="text-[10px] text-amber-200 font-medium uppercase tracking-wide">Classes</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Classes Today", value: stats.upcomingClasses, icon: BookOpen, light: "bg-blue-50 text-blue-700" },
            { label: "Pending Reviews", value: stats.pendingAssignments, icon: ClipboardList, light: "bg-amber-50 text-amber-700" },
            { label: "Total Students", value: stats.studentCount, icon: Users, light: "bg-emerald-50 text-emerald-700" },
            { label: "Voice Requests", value: stats.voiceRequests, icon: Phone, light: "bg-indigo-50 text-indigo-700" },
          ].map((card, i) => (
            <motion.div key={card.label} {...fadeUp(i * 0.05)}
              className="rounded-lg bg-card border border-line p-5 shadow-card"
            >
              <div className={`inline-flex rounded-md p-2 ${card.light}`}>
                <card.icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-2xl font-bold text-ink">{card.value}</p>
              <p className="mt-0.5 text-sm text-muted">{card.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Quick Actions */}
          <motion.div {...fadeUp(0.2)}>
            <h2 className="mb-3 text-base font-semibold text-gray-800 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" /> Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => (
                <Link
                  key={action.label}
                  to={action.to}
                  className="flex items-center gap-3 rounded-lg border border-line bg-card p-3.5 shadow-card transition-colors hover:border-primary/40 hover:bg-surface"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <action.icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-semibold text-ink">{action.label}</span>
                </Link>
              ))}
            </div>

            {/* Add Class CTA */}
            <Link
              to="/teacher/classes"
              className="mt-4 flex items-center gap-3 rounded-lg border-b-2 border-[#C89B2B] bg-[#0B2C5D] p-4 text-white shadow-sm transition-colors hover:bg-[#144795]"
            >
              <PlusCircle className="h-5 w-5 text-amber-300 shrink-0" />
              <div>
                <p className="font-semibold text-sm">Create New Class</p>
                <p className="text-xs text-slate-200">Add a new course to your roster</p>
              </div>
              <ArrowRight className="ml-auto h-4 w-4 text-amber-300" />
            </Link>
          </motion.div>

          {/* Today's Classes */}
          <motion.div {...fadeUp(0.25)} className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-indigo-500" /> Today's Classes
              </h2>
              <Link to="/teacher/classes" className="text-xs text-indigo-600 font-medium hover:underline flex items-center gap-1">
                Manage <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {classes.length === 0 ? (
                <div className="rounded-xl bg-white border border-gray-100 p-4 text-sm text-gray-500">
                  No courses assigned yet. Create one in My Classes.
                </div>
              ) : (
                classes.slice(0, 4).map((cls, i) => (
                  <motion.div key={cls._id || i} {...fadeUp(0.3 + i * 0.07)} whileHover={{ x: 4 }}
                    className="flex items-center justify-between rounded-xl bg-white border border-gray-100 p-4 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
                        <BookOpen className="h-5 w-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{cls.title}</p>
                        <p className="text-xs text-gray-400">
                          {cls.code} · {cls.studentsCount ?? 0} students · {cls.room || "Hall A"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="rounded-full px-2.5 py-1 text-xs font-semibold bg-indigo-50 text-indigo-600">
                        {cls.schedule || "Scheduled"}
                      </span>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Recent Assignments */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-amber-500" /> Recent Assignments
                </h2>
                <Link to="/teacher/assignments" className="text-xs text-indigo-600 font-medium hover:underline flex items-center gap-1">
                  Grade <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="space-y-2">
                {assignments.length === 0 ? (
                  <div className="rounded-lg bg-white border border-gray-100 px-4 py-3 text-xs text-gray-500">
                    No assignments created yet.
                  </div>
                ) : (
                  assignments.slice(0, 4).map((a, i) => {
                    const urgent = new Date(a.dueDate) - new Date() < 2 * 24 * 60 * 60 * 1000;
                    return (
                      <motion.div key={a._id || i} {...fadeUp(0.4 + i * 0.06)}
                        className="flex items-center justify-between rounded-lg bg-white border border-gray-100 px-4 py-3 shadow-sm"
                      >
                        <div className="flex items-center gap-3">
                          {urgent
                            ? <Clock className="h-4 w-4 text-red-500 shrink-0" />
                            : <CheckCircle2 className="h-4 w-4 text-gray-300 shrink-0" />
                          }
                          <div>
                            <p className="text-sm font-medium text-gray-700">{a.title}</p>
                            <p className="text-xs text-gray-400">
                              {a.course} · {a.submitted ?? 0}/{a.total ?? 0} submitted
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${urgent ? "bg-red-50 text-red-600" : "bg-gray-100 text-gray-500"}`}>
                          {new Date(a.dueDate).toLocaleDateString()}
                        </span>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.div>
        </div>

        <TeacherTimetable classes={classes} uploadedTimetable={uploadedTimetable} />
      </div>
    </TeacherLayout>
  );
}
