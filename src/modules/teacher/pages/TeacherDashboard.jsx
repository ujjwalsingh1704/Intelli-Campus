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
import { useAuth } from "../../../context/AuthContext";
import { UnansweredCallsAlert } from "../../../shared/components/UnansweredCallsAlert";
import { ChannelEffectivenessChart } from "../../../shared/components/ChannelEffectivenessChart";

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

const mockTasks = [
  { title: "Grade CS301 Lab Reports", course: "CS301", due: "Today", urgent: true },
  { title: "Update MATH201 Syllabus", course: "MATH201", due: "Tomorrow", urgent: false },
  { title: "Post EC401 Quiz Results", course: "EC401", due: "In 3 days", urgent: false },
];

const mockClasses = [
  { name: "Data Structures", code: "CS301", students: 42, time: "9:00 AM", status: "active" },
  { name: "Calculus II", code: "MATH201", students: 38, time: "11:00 AM", status: "active" },
  { name: "Network Theory", code: "EC401", students: 29, time: "2:00 PM", status: "upcoming" },
];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    upcomingClasses: 3,
    pendingAssignments: 3,
    studentCount: 109,
    voiceRequests: 5,
  });

  useEffect(() => {
    teacherService.getDashboard().then(({ data }) => setStats(data)).catch(() => {});
  }, []);

  const firstName = user?.name?.split(" ")[0] || "Professor";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <TeacherLayout title="Dashboard">
      <div className="mx-auto max-w-7xl space-y-6 pb-10">

        {/* Hero Banner */}
        <motion.div {...fadeUp(0)}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 p-8 text-white shadow-lg"
        >
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="absolute right-20 -top-4 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-6 left-1/3 h-32 w-32 rounded-full bg-white/5" />

          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-indigo-200 text-sm font-medium">{greeting}, Professor 👋</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">{firstName}</h1>
              <p className="mt-2 text-indigo-100 text-sm">
                You have <span className="font-semibold text-white">{stats.upcomingClasses} classes</span> and <span className="font-semibold text-white">{stats.pendingAssignments} assignments</span> to review today.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30">
                <span className="text-2xl font-bold">{stats.studentCount}</span>
                <span className="text-[10px] text-indigo-200 font-medium uppercase tracking-wide">Students</span>
              </div>
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30">
                <span className="text-2xl font-bold">{stats.upcomingClasses}</span>
                <span className="text-[10px] text-indigo-200 font-medium uppercase tracking-wide">Classes</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Classes Today", value: stats.upcomingClasses, icon: BookOpen, light: "bg-blue-50 text-blue-600", gradient: "from-blue-400 to-indigo-500" },
            { label: "Pending Reviews", value: stats.pendingAssignments, icon: ClipboardList, light: "bg-amber-50 text-amber-600", gradient: "from-amber-400 to-orange-500" },
            { label: "Total Students", value: stats.studentCount, icon: Users, light: "bg-emerald-50 text-emerald-600", gradient: "from-emerald-400 to-green-500" },
            { label: "Voice Requests", value: stats.voiceRequests, icon: Phone, light: "bg-violet-50 text-violet-600", gradient: "from-violet-400 to-purple-500" },
          ].map((card, i) => (
            <motion.div key={card.label} {...fadeUp(i * 0.08)}
              whileHover={{ y: -4 }}
              className="relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm"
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

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Quick Actions */}
          <motion.div {...fadeUp(0.2)}>
            <h2 className="mb-3 text-base font-semibold text-gray-800 flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" /> Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => (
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

            {/* Add Class CTA */}
            <motion.div whileHover={{ scale: 1.01 }} className="mt-4">
              <Link to="/teacher/classes"
                className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 p-4 text-white shadow-md hover:shadow-lg transition-shadow"
              >
                <PlusCircle className="h-5 w-5 text-white/80" />
                <div>
                  <p className="font-semibold text-sm">Create New Class</p>
                  <p className="text-xs text-indigo-200">Add a new course to your roster</p>
                </div>
                <ArrowRight className="ml-auto h-4 w-4" />
              </Link>
            </motion.div>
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
              {mockClasses.map((cls, i) => (
                <motion.div key={i} {...fadeUp(0.3 + i * 0.07)} whileHover={{ x: 4 }}
                  className="flex items-center justify-between rounded-xl bg-white border border-gray-100 p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${cls.status === "active" ? "bg-indigo-100" : "bg-gray-100"}`}>
                      <BookOpen className={`h-5 w-5 ${cls.status === "active" ? "text-indigo-600" : "text-gray-400"}`} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{cls.name}</p>
                      <p className="text-xs text-gray-400">{cls.code} · {cls.students} students</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls.status === "active" ? "bg-indigo-50 text-indigo-600" : "bg-gray-100 text-gray-500"}`}>
                      {cls.time}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Pending Tasks */}
            <div className="mt-4">
              <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
                <ClipboardList className="h-4 w-4 text-amber-500" /> Pending Tasks
              </h2>
              <div className="space-y-2">
                {mockTasks.map((t, i) => (
                  <motion.div key={i} {...fadeUp(0.4 + i * 0.06)}
                    className="flex items-center justify-between rounded-lg bg-white border border-gray-100 px-4 py-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      {t.urgent
                        ? <Clock className="h-4 w-4 text-red-500 shrink-0" />
                        : <CheckCircle2 className="h-4 w-4 text-gray-300 shrink-0" />
                      }
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t.title}</p>
                        <p className="text-xs text-gray-400">{t.course}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${t.urgent ? "bg-red-50 text-red-600" : "bg-gray-100 text-gray-500"}`}>
                      {t.due}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        <UnansweredCallsAlert />
        <ChannelEffectivenessChart />
      </div>
    </TeacherLayout>
  );
}
