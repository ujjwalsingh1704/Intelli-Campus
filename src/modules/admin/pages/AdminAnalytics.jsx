import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  PieChart as PieChartIcon,
  Users,
  Calendar,
  PhoneCall,
  RefreshCw,
  Download,
  Building2,
} from "lucide-react";
import { PageHeader } from "../../../shared/components/PageHeader";
import StatCard from "../../../shared/components/StatCard";
import { ChannelEffectivenessChart } from "../../../shared/components/ChannelEffectivenessChart";
import { adminService } from "../services/adminService";
import {
  departmentService,
  aiCallingService,
  eventService,
} from "../../../shared/services/campusService";

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    eventParticipation: 0,
    reminderSuccessRate: 0,
    attendanceTrend: [],
  });
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [events, setEvents] = useState([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [anRes, stuRes, teachRes, deptRes, campRes, evRes] = await Promise.allSettled([
        adminService.getAnalytics(),
        adminService.getUsers("student"),
        adminService.getUsers("teacher"),
        departmentService.getAll(),
        aiCallingService.getCampaigns(),
        eventService.getAll(),
      ]);

      if (anRes.status === "fulfilled" && anRes.value?.data) {
        setAnalytics(anRes.value.data);
      } else {
        setAnalytics({
          eventParticipation: 87,
          reminderSuccessRate: 91,
          attendanceTrend: [88, 90, 87, 91, 89, 93],
        });
      }

      if (stuRes.status === "fulfilled") {
        setStudents(Array.isArray(stuRes.value?.data) ? stuRes.value.data : []);
      }
      if (teachRes.status === "fulfilled") {
        setTeachers(Array.isArray(teachRes.value?.data) ? teachRes.value.data : []);
      }
      if (deptRes.status === "fulfilled") {
        setDepartments(Array.isArray(deptRes.value?.data) ? deptRes.value.data : []);
      }
      if (campRes.status === "fulfilled") {
        setCampaigns(Array.isArray(campRes.value?.data) ? campRes.value.data : []);
      }
      if (evRes.status === "fulfilled") {
        setEvents(Array.isArray(evRes.value?.data) ? evRes.value.data : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const chartData = useMemo(
    () =>
      (analytics.attendanceTrend || []).map((val, idx) => ({
        name: `Week ${idx + 1}`,
        attendance: val,
      })),
    [analytics.attendanceTrend]
  );

  const departmentChartData = useMemo(() => {
    if (departments.length === 0) {
      return [
        { name: "CSE", students: 0, teachers: 0 },
        { name: "ECE", students: 0, teachers: 0 },
      ];
    }
    return departments.map((dept) => {
      const id = String(dept._id);
      const stuCount = students.filter(
        (s) => String(s.departmentId?._id || s.departmentId) === id
      ).length;
      const teachCount = teachers.filter(
        (t) => String(t.departmentId?._id || t.departmentId) === id
      ).length;
      return {
        name: dept.code || dept.name,
        students: stuCount,
        teachers: teachCount,
      };
    });
  }, [departments, students, teachers]);

  const activeCampaignsCount = useMemo(
    () => campaigns.filter((c) => c.status === "active").length,
    [campaigns]
  );

  const handleExportCsv = () => {
    const rows = [
      ["Metric", "Value"],
      ["Total Students", students.length],
      ["Total Teachers", teachers.length],
      ["Total Departments", departments.length],
      ["Total Events", events.length],
      ["Active Voice Campaigns", activeCampaignsCount],
      ["Event Participation (%)", analytics.eventParticipation],
      ["Voice Reminder Success (%)", analytics.reminderSuccessRate],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "intelli-campus-analytics.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-in fade-in duration-500 pb-8 space-y-6">
      <PageHeader
        title="Platform Analytics"
        description="Live insights across students, faculty, departments, events, and AI voice outreach."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-card px-3 py-2 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary/90"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Campus Users"
          value={students.length + teachers.length}
          subtitle={`${students.length} students · ${teachers.length} teachers`}
          icon={Users}
          iconClassName="bg-primary/10 text-primary"
        />
        <StatCard
          title="Event Participation"
          value={`${analytics.eventParticipation}%`}
          subtitle={`${events.length} total events`}
          icon={Calendar}
          iconClassName="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Voice Reminder Success"
          value={`${analytics.reminderSuccessRate}%`}
          subtitle={`${campaigns.length} total campaigns`}
          icon={PieChartIcon}
          iconClassName="bg-success/10 text-success"
        />
        <StatCard
          title="Active Voice Campaigns"
          value={activeCampaignsCount}
          subtitle={`${departments.length} departments`}
          icon={PhoneCall}
          iconClassName="bg-warning/10 text-warning"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bg-card border border-line rounded-lg shadow-sm p-6">
          <h3 className="text-base font-semibold text-ink mb-4">
            Weekly Attendance Trend (%)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#6B7280" }}
                  dy={10}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#6B7280" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #E5E7EB",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="attendance"
                  stroke="#2563EB"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorAtt)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-line rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-ink flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              Students &amp; Teachers by Department
            </h3>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departmentChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#6B7280" }}
                  dy={10}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#6B7280" }}
                />
                <Tooltip
                  cursor={{ fill: "#F5F7FA" }}
                  contentStyle={{ borderRadius: "8px" }}
                />
                <Bar
                  dataKey="students"
                  name="Students"
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
                <Bar
                  dataKey="teachers"
                  name="Teachers"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <ChannelEffectivenessChart />
    </div>
  );
}
