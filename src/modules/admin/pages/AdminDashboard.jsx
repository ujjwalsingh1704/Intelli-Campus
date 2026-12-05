import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users, GraduationCap, Building2, Calendar,
  Mic, ArrowRight, Activity, PhoneCall,
  TrendingUp, Shield, BarChart2, ChevronRight,
  Zap, UserCheck, BookOpen, Bell
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar,
} from "recharts";
import { motion } from "framer-motion";
import { PageHeader } from "../../../shared/components/PageHeader";
import { adminService } from "../services/adminService";
import { useAuth } from "../../../context/AuthContext";
import { UnansweredCallsAlert } from "../../../shared/components/UnansweredCallsAlert";
import { ChannelEffectivenessChart } from "../../../shared/components/ChannelEffectivenessChart";

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay },
});

const mockActivityData = [
  { name: "Mon", active: 400, events: 240, calls: 120 },
  { name: "Tue", active: 300, events: 139, calls: 220 },
  { name: "Wed", active: 550, events: 980, calls: 210 },
  { name: "Thu", active: 450, events: 390, calls: 250 },
  { name: "Fri", active: 400, events: 480, calls: 180 },
  { name: "Sat", active: 200, events: 380, calls: 90 },
  { name: "Sun", active: 250, events: 430, calls: 110 },
];

const recentActivity = [
  { action: "New student registered", detail: "Priya Sharma joined as Student", time: "2 min ago", type: "user" },
  { action: "New club created", detail: "Robotics Club by Admin", time: "18 min ago", type: "club" },
  { action: "Event published", detail: "Tech Fest 2026 — Nov 12", time: "1 hr ago", type: "event" },
  { action: "Faculty added", detail: "Dr. Ramesh Kumar onboarded", time: "3 hr ago", type: "teacher" },
];

const activityIcon = (type) => {
  const map = {
    user: { icon: UserCheck, bg: "bg-blue-100", text: "text-blue-600" },
    club: { icon: Users, bg: "bg-violet-100", text: "text-violet-600" },
    event: { icon: Calendar, bg: "bg-amber-100", text: "text-amber-600" },
    teacher: { icon: BookOpen, bg: "bg-emerald-100", text: "text-emerald-600" },
  };
  return map[type] || map.user;
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalDepartments: 0,
    upcomingEvents: 0,
    activeReminders: 0,
  });

  useEffect(() => {
    adminService.getDashboard().then(({ data }) => setStats(data)).catch(() => {
      setStats({ totalStudents: 1240, totalTeachers: 86, totalDepartments: 12, upcomingEvents: 24, activeReminders: 18 });
    });
  }, []);

  const firstName = user?.name?.split(" ")[0] || "Admin";

  return (
    <div className="animate-in fade-in duration-500 pb-10 space-y-6">

      {/* Hero Banner */}
      <motion.div {...fadeUp(0)}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-800 via-blue-900 to-indigo-900 p-8 text-white shadow-xl"
      >
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/5" />
        <div className="absolute right-32 top-4 h-28 w-28 rounded-full bg-white/5" />
        <div className="absolute -bottom-8 left-1/4 h-36 w-36 rounded-full bg-blue-500/10" />
        {/* Live indicator */}
        <div className="absolute top-6 right-6 flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-sm border border-white/10">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-medium text-emerald-300">System Online</span>
        </div>

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                <Shield className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-medium text-blue-200">Admin Portal</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Welcome, {firstName} 👋</h1>
            <p className="mt-2 text-blue-200 text-sm max-w-md">
              Platform running smoothly · <span className="text-white font-semibold">{stats.totalStudents} students</span> · <span className="text-white font-semibold">{stats.totalTeachers} faculty</span> across <span className="text-white font-semibold">{stats.totalDepartments} departments</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            {[
              { label: "Students", value: stats.totalStudents },
              { label: "Faculty", value: stats.totalTeachers },
              { label: "Events", value: stats.upcomingEvents },
            ].map((m) => (
              <div key={m.label} className="flex flex-col items-center justify-center h-16 w-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                <span className="text-xl font-bold">{m.value}</span>
                <span className="text-[10px] text-blue-300 uppercase tracking-wide font-medium">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Students", value: stats.totalStudents, icon: GraduationCap, light: "bg-blue-50 text-blue-600", gradient: "from-blue-400 to-indigo-500", trend: "+12% this month" },
          { label: "Faculty Members", value: stats.totalTeachers, icon: Users, light: "bg-indigo-50 text-indigo-600", gradient: "from-indigo-400 to-violet-500", trend: "+2 this month" },
          { label: "Departments", value: stats.totalDepartments, icon: Building2, light: "bg-amber-50 text-amber-600", gradient: "from-amber-400 to-orange-500", trend: null },
          { label: "Upcoming Events", value: stats.upcomingEvents, icon: Calendar, light: "bg-emerald-50 text-emerald-600", gradient: "from-emerald-400 to-green-500", trend: "+5 this week" },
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
            {card.trend && (
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600">
                <TrendingUp className="h-3 w-3" /> {card.trend}
              </p>
            )}
            <div className={`absolute bottom-0 right-0 h-20 w-20 rounded-tl-full bg-gradient-to-br ${card.gradient} opacity-5`} />
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Area Chart */}
        <motion.div {...fadeUp(0.2)} className="lg:col-span-2 rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-500" /> Platform Activity
              </h3>
              <p className="text-sm text-gray-400 mt-0.5">User engagement over the past week</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">This Week</span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #E5E7EB", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)", fontSize: 13 }}
                />
                <Area type="monotone" dataKey="active" name="Active Users" stroke="#3B82F6" strokeWidth={2.5} fill="url(#colorActive)" />
                <Area type="monotone" dataKey="events" name="Events" stroke="#8B5CF6" strokeWidth={2} fill="url(#colorEvents)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Bar Chart + Voice Agent */}
        <motion.div {...fadeUp(0.25)} className="flex flex-col gap-4">
          <div className="rounded-2xl bg-white border border-gray-100 p-5 shadow-sm flex-1">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <PhoneCall className="h-4 w-4 text-violet-500" /> Voice AI Traffic
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Daily call volume</p>
              </div>
            </div>
            <div className="h-[160px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mockActivityData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                  <Tooltip cursor={{ fill: "#F9FAFB" }} contentStyle={{ borderRadius: "10px", fontSize: 12 }} />
                  <Bar dataKey="calls" fill="#8B5CF6" radius={[4, 4, 0, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Voice Agent CTA */}
          <Link to="/admin/voice-agent">
            <motion.div whileHover={{ scale: 1.02 }}
              className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-violet-600 to-purple-700 p-4 text-white shadow-md hover:shadow-lg transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
                  <Mic className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-sm">AI Voice Agent</p>
                  <p className="text-xs text-violet-200">{stats.activeReminders} reminders active</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-white/70" />
            </motion.div>
          </Link>
        </motion.div>
      </div>

      {/* Bottom Row: Recent Activity + Quick Links */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Activity */}
        <motion.div {...fadeUp(0.3)} className="lg:col-span-2 rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-500" /> Recent Activity
            </h3>
            <Link to="/admin/users" className="text-xs text-blue-600 font-medium hover:underline flex items-center gap-1">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentActivity.map((item, i) => {
              const { icon: Icon, bg, text } = activityIcon(item.type);
              return (
                <motion.div key={i} {...fadeUp(0.35 + i * 0.06)}
                  className="flex items-center gap-4 rounded-xl bg-gray-50 px-4 py-3"
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg}`}>
                    <Icon className={`h-4 w-4 ${text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{item.action}</p>
                    <p className="text-xs text-gray-400 truncate">{item.detail}</p>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">{item.time}</span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Quick Links */}
        <motion.div {...fadeUp(0.35)} className="rounded-2xl bg-white border border-gray-100 p-6 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-5">
            <Zap className="h-4 w-4 text-amber-500" /> Admin Actions
          </h3>
          <div className="space-y-2">
            {[
              { label: "Manage Users", to: "/admin/users", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Manage Events", to: "/admin/events", icon: Calendar, color: "text-emerald-600", bg: "bg-emerald-50" },
              { label: "Manage Clubs", to: "/admin/clubs", icon: Building2, color: "text-violet-600", bg: "bg-violet-50" },
              { label: "Analytics", to: "/admin/analytics", icon: BarChart2, color: "text-amber-600", bg: "bg-amber-50" },
              { label: "Voice Agent", to: "/admin/voice-agent", icon: Mic, color: "text-rose-600", bg: "bg-rose-50" },
            ].map((link, i) => (
              <motion.div key={link.label} whileHover={{ x: 4 }}>
                <Link to={link.to}
                  className="flex items-center justify-between rounded-xl px-4 py-3 hover:bg-gray-50 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${link.bg}`}>
                      <link.icon className={`h-4 w-4 ${link.color}`} />
                    </div>
                    <span className="text-sm font-medium text-gray-700">{link.label}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      <UnansweredCallsAlert />
      <ChannelEffectivenessChart />
    </div>
  );
}
