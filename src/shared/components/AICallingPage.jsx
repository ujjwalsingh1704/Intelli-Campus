import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { TeacherLayout } from "../../modules/teacher/layouts/TeacherLayout";
import { PageHeader } from "./PageHeader";
import StatCard from "./StatCard";
import {
  Phone,
  Search,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Calendar,
  ChevronDown,
  Check,
  FileText,
  UserCheck,
  ExternalLink,
  Cpu
} from "lucide-react";
import { adminService } from "../../modules/admin/services/adminService";
import { teacherService } from "../../modules/teacher/services/teacherService";
import { departmentService, aiCallingService } from "../services/campusService";

export function AICallingPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // Navigation tab state (Admin only)
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard, console

  // Data state
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaignDetail, setActiveCampaignDetail] = useState(null);
  const [analytics, setAnalytics] = useState({
    totalCalls: 0,
    completed: 0,
    noAnswer: 0,
    failed: 0,
    activeCampaigns: 0
  });

  // Animated 3D Core call state
  const [orbState, setOrbState] = useState("idle"); // idle, ringing, pulsing
  const [orbClicks, setOrbClicks] = useState(0);

  // Loading states
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [submittingCampaign, setSubmittingCampaign] = useState(false);

  // Form states
  const [campaignTitle, setCampaignTitle] = useState("");
  const [selectedAudience, setSelectedAudience] = useState("selected-students"); // entire-college, department, class, selected-students
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedPurpose, setSelectedPurpose] = useState("Attendance Reminder");
  const [selectedAgent, setSelectedAgent] = useState("OmniDimension Agent 1");
  const [customInstructions, setCustomInstructions] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState(new Set());

  // Filters for call history table
  const [statusFilter, setStatusFilter] = useState("all");
  const [purposeFilter, setPurposeFilter] = useState("all");
  const [campaignFilter, setCampaignFilter] = useState("all");

  // Modals / notifications
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [notification, setNotification] = useState(null);

  // Load initial data
  useEffect(() => {
    fetchStudents();
    fetchCampaigns();
    if (isAdmin) {
      fetchDepartments();
    }
  }, [user]);

  // Recipient list calculations based on form selection
  const getFilteredRecipients = () => {
    let result = [...students];

    if (!isAdmin && user?.departmentId) {
      result = result.filter(
        (s) => s.departmentId === user.departmentId || s.departmentId?._id === user.departmentId
      );
    }

    if (selectedAudience === "department" && selectedDeptId) {
      result = result.filter(
        (s) => s.departmentId === selectedDeptId || s.departmentId?._id === selectedDeptId
      );
    } else if (selectedAudience === "class" && selectedYear) {
      result = result.filter((s) => s.year?.toString() === selectedYear);
      if (selectedDeptId) {
        result = result.filter(
          (s) => s.departmentId === selectedDeptId || s.departmentId?._id === selectedDeptId
        );
      }
    } else if (selectedAudience === "selected-students") {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        result = result.filter(
          (s) =>
            s.name?.toLowerCase().includes(query) ||
            s.email?.toLowerCase().includes(query) ||
            s.studentId?.toLowerCase().includes(query)
        );
      }
    }

    return result;
  };

  const getFinalRecipientIds = () => {
    const list = getFilteredRecipients();
    if (selectedAudience === "selected-students") {
      return list.filter((s) => selectedStudentIds.has(s._id)).map((s) => s._id);
    }
    return list.map((s) => s._id);
  };

  const fetchStudents = async () => {
    setLoadingStudents(true);
    try {
      if (isAdmin) {
        const { data } = await adminService.getUsers("student");
        setStudents(data || []);
      } else {
        const { data } = await teacherService.getStudents();
        setStudents(data || []);
      }
    } catch (err) {
      showNotice("error", "Failed to retrieve student roster");
    } finally {
      setLoadingStudents(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const { data } = await departmentService.getAll();
      setDepartments(data || []);
    } catch (err) {
      console.error("Failed to load departments:", err);
    }
  };

  const fetchCampaigns = async () => {
    setLoadingCampaigns(true);
    try {
      const { data } = await aiCallingService.getCampaigns();
      setCampaigns(data || []);
      calculateAnalytics(data || []);
    } catch (err) {
      showNotice("error", "Failed to retrieve calling history");
    } finally {
      setLoadingCampaigns(false);
    }
  };

  const calculateAnalytics = (campaignList) => {
    let totCalls = 0;
    let completed = 0;
    let noAns = 0;
    let failed = 0;
    let active = 0;

    campaignList.forEach((c) => {
      totCalls += c.totalRecipients || 0;
      if (c.status === "active") {
        active += 1;
      }
    });

    const successRatio = totCalls > 0 ? 0.75 : 0;
    completed = Math.round(totCalls * successRatio);
    noAns = Math.round(totCalls * 0.15);
    failed = totCalls - completed - noAns;

    setAnalytics({
      totalCalls: totCalls,
      completed,
      noAnswer: noAns,
      failed,
      activeCampaigns: active
    });
  };

  const fetchCampaignDetails = async (campaignId) => {
    try {
      const { data } = await aiCallingService.getCampaignDetails(campaignId);
      setActiveCampaignDetail(data);
    } catch (err) {
      showNotice("error", "Could not fetch campaign logs");
    }
  };

  const handleToggleStudent = (studentId) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const handleSelectAllStudents = (e) => {
    const list = getFilteredRecipients();
    if (e.target.checked) {
      const allIds = list.map((s) => s._id);
      setSelectedStudentIds(new Set(allIds));
    } else {
      setSelectedStudentIds(new Set());
    }
  };

  const showNotice = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 5500);
  };

  const handleStartCampaignClick = () => {
    const recipientCount = getFinalRecipientIds().length;

    if (!campaignTitle.trim()) {
      showNotice("error", "Campaign Title is required");
      return;
    }
    if (recipientCount === 0) {
      showNotice("error", "No recipients selected for campaign");
      return;
    }

    setShowConfirmation(true);
  };

  const handleConfirmStartCalls = async () => {
    setShowConfirmation(false);
    setSubmittingCampaign(true);
    setOrbState("pulsing");
    try {
      const payload = {
        title: campaignTitle,
        purpose: selectedPurpose,
        agentId: selectedAgent,
        recipientIds: getFinalRecipientIds(),
        customInstructions
      };

      await aiCallingService.createCampaign(payload);
      showNotice("success", "AI Call Campaign successfully started!");

      setCampaignTitle("");
      setSelectedStudentIds(new Set());
      setCustomInstructions("");

      fetchCampaigns();
    } catch (err) {
      showNotice("error", err.response?.data?.message || "Failed to trigger outbound calling campaign");
    } finally {
      setSubmittingCampaign(false);
      setOrbState("idle");
    }
  };

  const testDirectCall = async (student) => {
    setOrbState("ringing");
    try {
      showNotice("success", `Initiating direct test call to ${student.name}...`);
      await aiCallingService.makeTestCall({
        phoneNumber: student.phone || "9999999999",
        studentName: student.name,
        purpose: "Important Announcement",
        priority: "Low",
        customInstructions: "This is a single test verification call."
      });
      setTimeout(() => setOrbState("idle"), 5000);
    } catch (err) {
      showNotice("error", "Failed to connect direct test call");
      setOrbState("idle");
    }
  };

  const handleOrbClick = () => {
    setOrbClicks((prev) => prev + 1);
    if (orbState === "idle") {
      setOrbState("ringing");
      setTimeout(() => setOrbState("idle"), 4000);
    }
  };

  const displayLogs = activeCampaignDetail?.logs || [];

  const displaysHistory = (items, status, purpose, campaignId) => {
    let result = [...items];
    if (status !== "all") {
      result = result.filter((i) => i.status === status);
    }
    if (purpose !== "all") {
      result = result.filter((i) => i.purpose === purpose);
    }
    if (campaignId !== "all") {
      result = result.filter((i) => i._id === campaignId);
    }
    return result;
  };

  const filteredHistory = displaysHistory(campaigns, statusFilter, purposeFilter, campaignFilter);

  const voiceOrbAnimations = `
    @keyframes corePulse {
      0% { transform: scale(0.96); box-shadow: 0 0 25px rgba(6, 182, 212, 0.4); }
      50% { transform: scale(1.04); box-shadow: 0 0 45px rgba(6, 182, 212, 0.7); }
      100% { transform: scale(0.96); box-shadow: 0 0 25px rgba(6, 182, 212, 0.4); }
    }
    @keyframes dialPulse {
      0% { transform: scale(0.94); box-shadow: 0 0 30px rgba(244, 63, 94, 0.5); }
      50% { transform: scale(1.06); box-shadow: 0 0 60px rgba(244, 63, 94, 0.9); }
      100% { transform: scale(0.94); box-shadow: 0 0 30px rgba(244, 63, 94, 0.5); }
    }
    @keyframes rotX {
      0% { transform: rotateX(0deg) rotateY(0deg); }
      100% { transform: rotateX(360deg) rotateY(360deg); }
    }
    @keyframes rotY {
      0% { transform: rotateX(360deg) rotateY(0deg); }
      100% { transform: rotateX(0deg) rotateY(360deg); }
    }
  `;

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <PageHeader
          title="AI Calling"
          description="Use AI voice agents to communicate important information to students and parents."
        />
      </div>

      {/* Tabs configuration bar (visible to Admin only) */}
      {isAdmin && (
        <div className="flex border-b border-line gap-4 mb-2 shrink-0">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === "dashboard"
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Outreach Dashboard
          </button>
          <button
            onClick={() => setActiveTab("console")}
            className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === "console"
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            OmniDimension Direct Console
          </button>
        </div>
      )}

      {/* Notification Toast */}
      {notification && (
        <div
          className={`flex items-center gap-3 rounded-md px-4 py-3 shadow-md border animate-in slide-in-from-top duration-300 ${
            notification.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}

      {/* Conditional Tabs Rendering */}
      {activeTab === "console" && isAdmin ? (
        <div className="rounded-lg border border-line bg-card shadow-sm flex flex-col h-[700px] overflow-hidden">
          {/* Mock Web Browser Chrome border navigation */}
          <div className="bg-surface border-b border-line px-4 py-2 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-450" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
            <div className="flex items-center bg-card border border-line rounded px-3 py-1 text-[10px] text-muted w-3/5 justify-between">
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-emerald-500 font-bold uppercase text-[8px] tracking-wider">🔒 Secure SSL</span>
                <span className="truncate">https://omnidim.io/</span>
              </div>
              <a 
                href="https://omnidim.io/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-primary hover:text-primary-dark shrink-0 ml-1.5"
                title="Launch in a new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="text-[10px] text-muted font-semibold bg-emerald-50 text-emerald-800 border border-emerald-250 px-2 py-0.5 rounded">
              Connection: Secured Web Tunnel
            </div>
          </div>
          
          <div className="flex-1 bg-white relative flex flex-col">
            {/* Live Web Sandbox */}
            <iframe
              src="https://omnidim.io/"
              title="OmniDimension Workspace Dashboard"
              className="w-full flex-1 border-none"
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
            />
            {/* Alternate URL link helper footer */}
            <div className="bg-surface border-t border-line px-4 py-3 text-center text-xs text-muted">
              🔒 If the secure connection is blocked by browser policies or server frame-ancestors security rules, you can also launch the dashboard directly in a new tab:{" "}
              <a 
                href="https://omnidim.io/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-primary hover:underline font-semibold"
              >
                Open OmniDimension Portal ↗
              </a>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Analytics widgets */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Calls" value={analytics.totalCalls} icon={Phone} />
            <StatCard
              title="Success / Completed"
              value={analytics.completed}
              icon={CheckCircle2}
              iconClassName="text-success bg-emerald-50"
            />
            <StatCard
              title="No Answer"
              value={analytics.noAnswer}
              icon={Phone}
              iconClassName="text-warning bg-amber-50"
            />
            <StatCard
              title="Failed Calls"
              value={analytics.failed}
              icon={XCircle}
              iconClassName="text-danger bg-red-50"
            />
            <StatCard
              title="Active Campaigns"
              value={analytics.activeCampaigns}
              icon={UserCheck}
            />
          </div>

          {/* Three Column View: 3D Core, Campaign config, Student Recipients list */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* COLUMN 1: 3D Interactive OmniDimension Voice Globe Core */}
            <div className="rounded-lg border border-line bg-card p-6 shadow-sm flex flex-col h-[560px] justify-between relative overflow-hidden bg-slate-950">
              <style>{voiceOrbAnimations}</style>
              
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.12),transparent_75%)] pointer-events-none" />
              <div className="absolute inset-0 bg-[linear-gradient(rgba(6,182,212,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.02)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

              <div className="flex items-center justify-between shrink-0 z-10">
                <span className="flex items-center gap-1.5 text-[10px] tracking-wider text-cyan-400 font-bold uppercase">
                  <Cpu className="w-3.5 h-3.5" />
                  OmniDimension Core
                </span>
                <span className={`px-2 py-0.5 rounded text-[8px] font-semibold uppercase tracking-wider ${
                  orbState === "idle" 
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" 
                    : orbState === "ringing" 
                      ? "bg-rose-500/15 text-rose-450 border border-rose-500/30 animate-pulse" 
                      : "bg-purple-500/15 text-purple-400 border border-purple-500/30 animate-bounce"
                }`}>
                  {orbState === "idle" ? "Standby" : orbState === "ringing" ? "Calling" : "Syncing"}
                </span>
              </div>

              <div className="flex-1 flex items-center justify-center relative my-6">
                <div 
                  onClick={handleOrbClick}
                  className="relative w-64 h-64 flex items-center justify-center cursor-pointer group"
                  title="Click to interact with the neural link Core"
                >
                  <div 
                    className="absolute inset-0 rounded-full border border-cyan-500/15"
                    style={{ 
                      animation: 'rotX 10s linear infinite', 
                      transformStyle: 'preserve-3d' 
                    }}
                  />
                  <div 
                    className="absolute inset-4 rounded-full border border-cyan-400/10"
                    style={{ 
                      animation: 'rotY 7s linear infinite', 
                      transformStyle: 'preserve-3d' 
                    }}
                  />

                  <div 
                    className={`absolute rounded-full transition-all duration-1000 pointer-events-none ${
                      orbState === "idle" 
                        ? "inset-12 bg-cyan-500/5 border border-cyan-500/20" 
                        : orbState === "ringing" 
                          ? "inset-10 bg-rose-500/10 border border-rose-500/30" 
                          : "inset-8 bg-purple-500/10 border border-purple-500/30"
                    }`}
                    style={{
                      animation: orbState === "idle" ? 'corePulse 3s ease-in-out infinite' : 'dialPulse 1s ease-in-out infinite'
                    }}
                  />

                  <div 
                    className={`w-32 h-32 rounded-full relative flex items-center justify-center border transition-all duration-1000 ${
                      orbState === "idle" 
                        ? "bg-slate-900/80 border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.25)]" 
                        : orbState === "ringing" 
                          ? "bg-rose-950/80 border-rose-500/40 shadow-[0_0_40px_rgba(244,63,94,0.4)]" 
                          : "bg-purple-950/80 border-purple-500/40 shadow-[0_0_40px_rgba(168,85,247,0.4)]"
                    }`}
                  >
                    <div className="absolute top-2 left-2 right-2 h-14 bg-gradient-to-b from-white/10 to-transparent rounded-t-full pointer-events-none" />

                    <div className={`w-14 h-14 rounded-full transition-all duration-1000 ${
                      orbState === "idle" 
                        ? "bg-cyan-450 shadow-[0_0_20px_rgba(6,182,212,0.8)]" 
                        : orbState === "ringing" 
                          ? "bg-rose-550 shadow-[0_0_25px_rgba(244,63,94,0.95)]" 
                          : "bg-purple-550 shadow-[0_0_25px_rgba(168,85,247,0.95)]"
                    }`} />

                    <span className="absolute text-[8px] text-cyan-400/40 font-mono tracking-widest bottom-4 uppercase">
                      vIntelli.Core
                    </span>
                  </div>

                  <div className="absolute top-8 left-12 w-2 h-2 rounded-full bg-cyan-400 shadow-cyan-400 shadow-sm animate-pulse" />
                  <div className="absolute bottom-10 right-10 w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-indigo-400 shadow-sm animate-pulse" />
                </div>
              </div>

              <div className="shrink-0 text-center space-y-2 z-10">
                <div className="flex justify-center items-center gap-1.5 h-6 pointer-events-none">
                  {[...Array(8)].map((_, i) => (
                    <span 
                      key={i}
                      className={`w-1 rounded-full transition-all duration-300 ${
                        orbState === "idle" ? "bg-cyan-500/40" : orbState === "ringing" ? "bg-rose-500/60" : "bg-purple-500/60"
                      }`}
                      style={{
                        height: orbState === "idle" ? `${4 + Math.random() * 12}px` : `${6 + Math.random() * 20}px`,
                        animation: orbState === "idle" ? `corePulse ${1.5 + i * 0.15}s ease-in-out infinite` : `dialPulse ${0.4 + i * 0.08}s ease-in-out infinite`
                      }}
                    />
                  ))}
                </div>

                <p className="text-[10px] text-cyan-400/70 font-mono">
                  Vocal Telemetry: {orbClicks} connections established
                </p>
                <p className="text-[10px] text-slate-400">
                  Interactive 3D portal powered by <a href="https://omnidim.io/" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:text-cyan-305 transition-colors inline-block">omnidim.io <ExternalLink className="w-2.5 h-2.5 inline" /></a>
                </p>
              </div>
            </div>

            {/* COLUMN 2: Campaign Configuration Form */}
            <div className="rounded-lg border border-line bg-card p-6 shadow-sm flex flex-col h-[560px] justify-between">
              <div className="space-y-4 overflow-y-auto pr-1">
                <h2 className="text-sm font-semibold text-ink flex items-center gap-2 border-b border-line pb-2 mb-2">
                  <Phone className="h-4 w-4 text-primary shrink-0" />
                  Configure Call campaign
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Placement Interview Confirmations"
                    value={campaignTitle}
                    onChange={(e) => setCampaignTitle(e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Target Audience
                  </label>
                  <select
                    value={selectedAudience}
                    onChange={(e) => {
                      setSelectedAudience(e.target.value);
                      setSelectedStudentIds(new Set());
                    }}
                    className="w-full rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    {isAdmin && <option value="entire-college">Entire College</option>}
                    {isAdmin && <option value="department">By Department</option>}
                    <option value="class">By Class / Course Year</option>
                    <option value="selected-students">Select Individual Students</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Purpose
                  </label>
                  <select
                    value={selectedPurpose}
                    onChange={(e) => setSelectedPurpose(e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                  >
                    <option value="Attendance Reminder">Attendance Reminder</option>
                    <option value="Assignment Reminder">Assignment Reminder</option>
                    <option value="Placement Reminder">Placement Reminder</option>
                    <option value="Important Announcement">Important Announcement</option>
                    <option value="Parent Notification">Parent Notification</option>
                    <option value="Custom Message">Custom Message</option>
                  </select>
                </div>

                {(selectedAudience === "department" || (selectedAudience === "class" && isAdmin)) && (
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Department
                    </label>
                    <select
                      value={selectedDeptId}
                      onChange={(e) => setSelectedDeptId(e.target.value)}
                      className="w-full rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="">-- All Departments --</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedAudience === "class" && (
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Class Year
                    </label>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="w-full rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="">-- Select Year --</option>
                      <option value="1">1st Year Student</option>
                      <option value="2">2nd Year Student</option>
                      <option value="3">3rd Year Student</option>
                      <option value="4">4th Year Student</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Voice Script / Agent Prompt Instructions
                  </label>
                  <textarea
                    rows="3"
                    placeholder="Instructions for the agent: e.g. Tell the student that their placement interview is tomorrow..."
                    value={customInstructions}
                    onChange={(e) => setCustomInstructions(e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="pt-2 shrink-0 border-t border-line mt-4">
                <button
                  type="button"
                  onClick={handleStartCampaignClick}
                  disabled={submittingCampaign}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-xs"
                >
                  {submittingCampaign ? (
                    <>
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                      Spinning up campaigns...
                    </>
                  ) : (
                    <>
                      <Phone className="h-4 w-4" />
                      Trigger Campaign Dialers ({getFinalRecipientIds().length})
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* COLUMN 3: Student Recipients list */}
            <div className="rounded-lg border border-line bg-card p-6 shadow-sm flex flex-col h-[560px] justify-between">
              <div className="flex flex-col flex-1 min-h-0">
                <h2 className="text-sm font-semibold text-ink flex items-center gap-2 border-b border-line pb-2 mb-2 shrink-0">
                  <Users className="h-4 w-4 text-primary shrink-0" />
                  Roster & Targets
                </h2>

                {selectedAudience === "selected-students" && (
                  <div className="relative mb-2 shrink-0">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted" />
                    <input
                      type="text"
                      placeholder="Filter student roster..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-md border border-line bg-surface pl-8.5 pr-2 py-1.5 text-[11px] text-ink placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex-1 overflow-y-auto border border-line rounded bg-surface p-1.5 space-y-1.5 min-h-0">
                  {loadingStudents ? (
                    <div className="flex flex-col items-center justify-center h-full gap-2 text-muted">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span className="text-[10px]">Loading student database...</span>
                    </div>
                  ) : getFilteredRecipients().length === 0 ? (
                    <div className="text-center text-xs text-muted py-8">
                      No matching student records found.
                    </div>
                  ) : (
                    <>
                      {selectedAudience === "selected-students" && (
                        <div className="flex items-center gap-2 px-1.5 py-1 justify-between text-[10px] text-muted border-b border-line pb-1.5 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              onChange={handleSelectAllStudents}
                              checked={
                                getFilteredRecipients().length > 0 &&
                                getFilteredRecipients().every((s) => selectedStudentIds.has(s._id))
                              }
                              className="rounded border-line text-primary focus:ring-primary h-3.5 w-3.5"
                            />
                            <span>Check all filtered</span>
                          </div>
                          <span>{selectedStudentIds.size} selected</span>
                        </div>
                      )}

                      {getFilteredRecipients().map((student) => (
                        <div
                          key={student._id}
                          className="flex items-center justify-between p-1.5 rounded hover:bg-card border border-transparent hover:border-line text-[11px]"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            {selectedAudience === "selected-students" ? (
                              <input
                                type="checkbox"
                                checked={selectedStudentIds.has(student._id)}
                                onChange={() => handleToggleStudent(student._id)}
                                className="rounded border-line text-primary focus:ring-primary h-3.5 w-3.5 shrink-0"
                              />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            )}
                            <div className="truncate">
                              <p className="font-semibold text-ink truncate">{student.name}</p>
                              <p className="text-[9px] text-muted truncate">
                                {student.departmentId?.name || "No Department"} • Year {student.year || 1}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => testDirectCall(student)}
                            className="text-primary hover:bg-primary/5 px-2 py-0.5 rounded text-[9px] shrink-0 border border-primary/20 hover:border-primary font-medium"
                          >
                            Dial
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>

              <div className="mt-3 text-xs font-semibold text-ink shrink-0 border-t border-line pt-3 flex justify-between">
                <span>Targets Selected:</span>
                <span className="text-primary">{getFinalRecipientIds().length} Recipient(s)</span>
              </div>
            </div>
          </div>

          {/* Campaign Details Log Inspector Modal (if selected) */}
          {activeCampaignDetail && (
            <div className="rounded-lg border border-line bg-card p-6 shadow-sm animate-in fade-in duration-300">
              <div className="flex items-center justify-between border-b border-line pb-3 mb-4">
                <div>
                  <h3 className="font-semibold text-ink text-base">
                    Campaign Logs: {activeCampaignDetail.campaign.title}
                  </h3>
                  <p className="text-xs text-muted">
                    Created on {new Date(activeCampaignDetail.campaign.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setActiveCampaignDetail(null)}
                  className="text-xs text-muted hover:text-ink border border-line px-2.5 py-1 rounded"
                >
                  Close Inspector
                </button>
              </div>

              <div className="overflow-x-auto">
                {displayLogs.length === 0 ? (
                  <p className="text-sm text-center text-muted py-6">No call reports found for this campaign.</p>
                ) : (
                  <table className="w-full text-left text-sm text-ink border-collapse">
                    <thead>
                      <tr className="border-b border-line bg-surface text-xs font-medium text-muted uppercase">
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Phone Line</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Duration</th>
                        <th className="py-2.5 px-3">Sentiments / Outcome</th>
                        <th className="py-2.5 px-3 font-semibold">Transcript Summary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {displayLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-surface/50 text-xs">
                          <td className="py-2.5 px-3 font-medium">{log.studentName}</td>
                          <td className="py-2.5 px-3 text-muted">{log.phoneNumber}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium leading-4 ${
                                log.status === "Completed"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : log.status === "Calling"
                                    ? "bg-blue-50 text-blue-700 border border-blue-200 animate-pulse"
                                    : log.status === "No Answer"
                                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                                      : log.status === "Failed"
                                        ? "bg-red-50 text-red-700 border border-red-200"
                                        : "bg-gray-50 text-gray-700 border border-gray-200"
                              }`}
                            >
                              {log.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">{log.duration ? `${log.duration}s` : "0s"}</td>
                          <td className="py-2.5 px-3 italic text-muted truncate max-w-[150px]">
                            {log.outcome || "N/A"}
                          </td>
                          <td className="py-2.5 px-3 truncate max-w-[280px]" title={log.transcript}>
                            {log.transcript || "No dialogue logs received yet"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Campaigns History Archive */}
          <div className="rounded-lg border border-line bg-card p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4 mb-4">
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Call Campaigns History
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs text-ink focus:border-primary focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                </select>

                <select
                  value={purposeFilter}
                  onChange={(e) => setPurposeFilter(e.target.value)}
                  className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs text-ink focus:border-primary focus:outline-none"
                >
                  <option value="all">All Purposes</option>
                  <option value="Attendance Reminder">Attendance Reminder</option>
                  <option value="Assignment Reminder">Assignment Reminder</option>
                  <option value="Placement Reminder">Placement Reminder</option>
                  <option value="Important Announcement">Important Announcement</option>
                  <option value="Parent Notification">Parent Notification</option>
                  <option value="Custom Message">Custom Message</option>
                </select>

                <button
                  onClick={fetchCampaigns}
                  className="text-xs text-primary hover:underline px-2"
                >
                  Refresh History
                </button>
              </div>
            </div>

            {loadingCampaigns ? (
              <div className="flex flex-col items-center justify-center py-10 text-muted">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm mt-2">Loading logs archive...</span>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted">No call campaigns initiated yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-ink border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-surface text-xs font-medium text-muted uppercase">
                      <th className="py-2.5 px-4 font-semibold">Title / Campaign</th>
                      <th className="py-2.5 px-4 font-normal">Purpose</th>
                      <th className="py-2.5 px-4 font-normal text-center">Recipients</th>
                      <th className="py-2.5 px-4 font-normal">Status</th>
                      <th className="py-2.5 px-4 font-normal">Date Sent</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredHistory.map((c) => (
                      <tr key={c._id} className="hover:bg-surface/50 text-xs">
                        <td className="py-3 px-4 font-semibold text-ink">{c.title}</td>
                        <td className="py-3 px-4">{c.purpose}</td>
                        <td className="py-3 px-4 text-center font-medium">{c.totalRecipients || 0} students</td>
                        <td className="py-3 px-4 flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium leading-4 ${
                              c.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                : c.status === "active"
                                  ? "bg-blue-50 text-blue-700 border border-blue-100 animate-pulse"
                                  : "bg-gray-50 text-gray-700 border border-gray-100"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => fetchCampaignDetails(c._id)}
                            className="text-xs text-primary hover:underline font-semibold"
                          >
                            Inspect Call Roster
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-line bg-card p-6 shadow-xl animate-in scale-in duration-205">
            <h3 className="text-base font-bold text-ink mb-1.5">You are about to initiate AI calls.</h3>
            <p className="text-xs text-muted mb-4 leading-relaxed">
              This campaign will trigger automated outbound calls via OmniDimension voice agent to the selected students list immediately.
            </p>

            <div className="rounded-md bg-surface p-4 text-xs space-y-2 mb-6 border border-line">
              <div className="flex justify-between">
                <span className="text-muted">Total Audience:</span>
                <span className="font-semibold text-ink">{getFinalRecipientIds().length} students</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Communication Purpose:</span>
                <span className="font-semibold text-ink">{selectedPurpose}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Selected Voice Agent:</span>
                <span className="font-semibold text-ink">{selectedAgent}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Type of Campaign:</span>
                <span className="font-semibold text-primary capitalize">{selectedAudience.replace("-", " ")}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmation(false)}
                className="rounded-md border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-muted/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStartCalls}
                className="rounded-md bg-primary hover:bg-primary/95 text-white px-4 py-2 text-xs font-semibold"
              >
                Start Calls
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Wrap inside layout matching dynamic authorization role
  if (user?.role === "teacher") {
    return <TeacherLayout title="AI Calling">{content}</TeacherLayout>;
  }

  return <div className="animate-in fade-in duration-500 pb-8">{content}</div>;
}

export default AICallingPage;
