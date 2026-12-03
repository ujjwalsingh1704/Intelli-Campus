import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar, ClipboardList, Bell, BookOpen,
  ArrowRight, Star, Zap,
  ChevronRight, Clock, Users
} from "lucide-react";
import { motion } from "framer-motion";
import { StudentLayout } from "../layouts/StudentLayout";
import { studentService } from "../services/studentService";
import { useAuth } from "../../../context/AuthContext";

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay },
});

const quickActions = [
  { label: "My Courses", icon: BookOpen, to: "/student/courses", color: "from-blue-500 to-blue-600", bg: "bg-blue-50", text: "text-blue-600" },
  { label: "Assignments", icon: ClipboardList, to: "/student/assignments", color: "from-amber-500 to-orange-500", bg: "bg-amber-50", text: "text-amber-600" },
  { label: "Events", icon: Calendar, to: "/student/events", color: "from-violet-500 to-purple-600", bg: "bg-violet-50", text: "text-violet-600" },
  { label: "Clubs", icon: Users, to: "/student/clubs", color: "from-emerald-500 to-green-600", bg: "bg-emerald-50", text: "text-emerald-600" },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ upcomingEvents: 0, assignmentDeadlines: 0, activeReminders: 0, attendanceRate: null, enrolledCourses: 0, attendancePrediction: null, upcomingAssignments: [] });

  useEffect(() => {
    studentService.getDashboard().then(({ data }) => {
      setStats((current) => ({
        ...current,
        ...(data || {}),
        upcomingAssignments: Array.isArray(data?.upcomingAssignments) ? data.upcomingAssignments : [],
      }));
    }).catch((error) => console.error("Failed to load student dashboard:", error));
  }, []);

  const firstName = user?.name?.split(" ")[0] || "Student";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <StudentLayout title="Dashboard">
      <div className="mx-auto max-w-7xl space-y-6 pb-10">

        {/* Hero Banner */}
        <motion.div {...fadeUp(0)}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 p-8 text-white shadow-lg"
        >
          {/* Decorative circles */}
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="absolute -right-4 top-10 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute bottom-0 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-white/5" />

          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">{greeting} 👋</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">{firstName}</h1>
              <p className="mt-2 text-blue-100 text-sm">You have <span className="font-semibold text-white">{stats.assignmentDeadlines} assignments</span> due soon. Keep it up!</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30">
                <span className="text-2xl font-bold">{stats.attendanceRate ?? "—"}{stats.attendanceRate !== null ? "%" : ""}</span>
                <span className="text-[10px] text-blue-100 font-medium uppercase tracking-wide">Attendance</span>
              </div>
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30">
                <span className="text-2xl font-bold">{stats.enrolledCourses}</span>
                <span className="text-[10px] text-blue-100 font-medium uppercase tracking-wide">Courses</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Upcoming Events", value: stats.upcomingEvents, icon: Calendar, gradient: "from-blue-500 to-indigo-500", light: "bg-blue-50 text-blue-600" },
            { label: "Assignments Due", value: stats.assignmentDeadlines, icon: ClipboardList, gradient: "from-amber-400 to-orange-500", light: "bg-amber-50 text-amber-600" },
            { label: "Active Reminders", value: stats.activeReminders, icon: Bell, gradient: "from-violet-500 to-purple-600", light: "bg-violet-50 text-violet-600" },
            { label: "Enrolled Courses", value: stats.enrolledCourses, icon: BookOpen, gradient: "from-rose-500 to-pink-600", light: "bg-rose-50 text-rose-600" },
          ].map((card, i) => (
            <motion.div key={card.label} {...fadeUp(i * 0.08)}
              whileHover={{ y: -4, boxShadow: "0 12px 28px -8px rgba(0,0,0,0.15)" }}
              className="relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm cursor-default"
            >
              <div className={`inline-flex rounded-xl p-2.5 ${card.light}`}>
                <card.icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-3xl font-bold text-gray-900">{card.value}</p>
              <p className="mt-0.5 text-sm text-gray-500">{card.label}</p>
              <div className={`absolute bottom-0 right-0 h-20 w-20 rounded-tl-full bg-gradient-to-br ${card.gradient} opacity-5`} />
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Quick Actions */}
          <motion.div {...fadeUp(0.2)} className="lg:col-span-1">
            <h2 className="mb-3 text-base font-semibold text-gray-800 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" /> Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action, i) => (
                <motion.div key={action.label} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Link to={action.to}
                    className={`flex flex-col items-center justify-center gap-2 rounded-xl ${action.bg} p-4 text-center transition-all hover:shadow-md`}
                  >
                    <div className={`rounded-lg bg-gradient-to-br ${action.color} p-2.5 shadow-sm`}>
                      <action.icon className="h-5 w-5 text-white" />
                    </div>
                    <span className={`text-xs font-semibold ${action.text}`}>{action.label}</span>
                  </Link>
                </motion.div>
              ))}
            </div>

          </motion.div>

          <div className="lg:col-span-1 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-800">Your 14 day attendance outlook</h2>
            {stats.attendancePrediction?.predictedAttendance14Days == null ? (
              <p className="mt-2 text-xs text-gray-500">There is not enough recorded attendance yet to make a prediction.</p>
            ) : (
              <>
                <p className="mt-2 text-2xl font-bold text-blue-700">{stats.attendancePrediction.predictedAttendance14Days}%</p>
                <p className="mt-1 text-xs text-gray-500">Based on {stats.attendancePrediction.recordsCount} recorded classes. {stats.attendancePrediction.recommendedAction}</p>
              </>
            )}
          </div>

          {/* Upcoming Assignments */}
          <motion.div {...fadeUp(0.25)} className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-blue-500" /> Upcoming Assignments
              </h2>
              <Link to="/student/assignments" className="text-xs text-blue-600 font-medium hover:underline flex items-center gap-1">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {stats.upcomingAssignments.map((a, i) => (
                <motion.div key={i} {...fadeUp(0.3 + i * 0.07)}
                  whileHover={{ x: 4 }}
                  className="flex items-center justify-between rounded-xl bg-white border border-gray-100 p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                      <Clock className="h-4 w-4 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{a.title}</p>
                      <p className="text-xs text-gray-400">{a.course}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                    {new Date(a.dueDate).toLocaleDateString()}
                  </span>
                </motion.div>
              ))}
              {stats.upcomingAssignments.length === 0 && <p className="rounded-xl border border-gray-100 bg-white p-4 text-sm text-gray-500">No upcoming assignments for your enrolled courses.</p>}
            </div>

            {/* Events CTA */}
            <motion.div whileHover={{ scale: 1.01 }} className="mt-4">
              <Link to="/student/events"
                className="flex items-center justify-between rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 p-4 text-white shadow-md hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20">
                    <Star className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold">Campus Events</p>
                    <p className="text-xs text-violet-200">{stats.upcomingEvents} upcoming campus events</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-white/80" />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </StudentLayout>
  );
}
