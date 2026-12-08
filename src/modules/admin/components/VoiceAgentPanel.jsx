import { useEffect, useMemo, useState } from "react";
import {
  Phone,
  Search,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
  Megaphone,
  BookmarkPlus,
  Send,
  History,
  UserCheck,
  Clock,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { PageHeader } from "../../../shared/components/PageHeader";
import StatCard from "../../../shared/components/StatCard";
import { PredictiveRiskRadar } from "./PredictiveRiskRadar";
import { adminService } from "../services/adminService";
import { teacherService } from "../../teacher/services/teacherService";
import { departmentService, aiCallingService } from "../../../shared/services/campusService";

const DEFAULT_DRAFTS = [
  {
    label: "Attendance Alert",
    purpose: "Attendance Reminder",
    text: "Hello, this is Intelli Campus. Your attendance is currently below the 85% requirement. Please attend upcoming classes regularly and meet your faculty advisor.",
  },
  {
    label: "Exam / Timetable",
    purpose: "Exam & Timetable Notice",
    text: "Hello, this is a reminder from Intelli Campus that the updated exam timetable has been published. Please check your portal Announcements and report 15 minutes early.",
  },
  {
    label: "Fee Clearance",
    purpose: "Fee Reminder",
    text: "Hello, this is a courtesy reminder from Intelli Campus Accounts regarding your pending semester fee clearance. Please complete payment before the due date.",
  },
  {
    label: "Faculty Briefing",
    purpose: "Faculty Meeting / Notice",
    text: "Hello Professor, this is a reminder from the Admin Office regarding the scheduled faculty briefing and timetable review. Kindly check your Teacher Dashboard.",
  },
  {
    label: "Placement Drive",
    purpose: "Placement Update",
    text: "Hello, this is Intelli Campus Placement Cell. You are shortlisted for the upcoming recruitment drive. Please review the venue and dress code on your portal.",
  },
];

const DRAFTS_STORAGE_KEY = "intelli_campus_admin_voice_drafts";

function statusBadgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (s === "calling" || s === "in-progress") return "bg-blue-50 text-blue-700 border-blue-200";
  if (s === "hung up" || s === "no answer" || s === "busy") return "bg-amber-50 text-amber-700 border-amber-200";
  if (s === "failed") return "bg-rose-50 text-rose-700 border-rose-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export function VoiceAgentPanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState("launch"); // launch | history
  const [notice, setNotice] = useState(null);

  // Roster & campaigns
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);

  const [loadingRoster, setLoadingRoster] = useState(false);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Campaign form
  const [targetRole, setTargetRole] = useState("student"); // student | teacher | both
  const [audienceMode, setAudienceMode] = useState("selected"); // selected | department | all
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());

  const [campaignTitle, setCampaignTitle] = useState("");
  const [purpose, setPurpose] = useState("Attendance Reminder");
  const [customInstructions, setCustomInstructions] = useState("");
  const [drafts, setDrafts] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return DEFAULT_DRAFTS;
  });

  // Quick single call
  const [quickName, setQuickName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickMessage, setQuickMessage] = useState("");
  const [quickCalling, setQuickCalling] = useState(false);

  // History filters
  const [historyStatus, setHistoryStatus] = useState("all");
  const [historySearch, setHistorySearch] = useState("");

  const showNotice = (type, message) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadRoster = async () => {
    setLoadingRoster(true);
    try {
      if (isAdmin) {
        const [stuRes, teachRes, deptRes] = await Promise.all([
          adminService.getUsers("student"),
          adminService.getUsers("teacher"),
          departmentService.getAll(),
        ]);
        setStudents(Array.isArray(stuRes.data) ? stuRes.data : []);
        setTeachers(Array.isArray(teachRes.data) ? teachRes.data : []);
        setDepartments(Array.isArray(deptRes.data) ? deptRes.data : []);
      } else {
        const { data } = await teacherService.getStudents();
        setStudents(Array.isArray(data) ? data : []);
      }
    } catch {
      showNotice("error", "Failed to load students and teachers.");
    } finally {
      setLoadingRoster(false);
    }
  };

  const loadCampaigns = async () => {
    setLoadingCampaigns(true);
    try {
      const { data } = await aiCallingService.getCampaigns();
      const list = Array.isArray(data) ? data : [];
      const hydrated = await Promise.all(
        list.slice(0, 15).map(async (c) => {
          try {
            const detail = await aiCallingService.getCampaignDetails(c._id);
            return { ...c, calls: detail?.data?.logs || detail?.data?.calls || [] };
          } catch {
            return { ...c, calls: [] };
          }
        })
      );
      const merged = [...hydrated, ...list.slice(15).map((c) => ({ ...c, calls: [] }))];
      setCampaigns(merged);
      if (merged.length > 0 && !selectedCampaignId) {
        setSelectedCampaignId(merged[0]._id);
      }
    } catch {
      showNotice("error", "Failed to load voice campaigns.");
    } finally {
      setLoadingCampaigns(false);
    }
  };

  useEffect(() => {
    loadRoster();
    loadCampaigns();
  }, [user?.id]);

  // Analytics computed directly from real DB campaigns
  const analytics = useMemo(() => {
    let totalCalls = 0;
    let completed = 0;
    let missed = 0;
    for (const c of campaigns) {
      for (const call of c.calls || []) {
        totalCalls += 1;
        const s = String(call.status || "").toLowerCase();
        if (s === "completed") completed += 1;
        else if (s === "no answer" || s === "hung up" || s === "failed" || s === "busy") {
          missed += 1;
        }
      }
    }
    return {
      totalCalls,
      completed,
      missed,
      activeCampaigns: campaigns.filter((c) => c.status === "active").length,
    };
  }, [campaigns]);

  // Filtered roster based on role, department, and search
  const visibleRoster = useMemo(() => {
    let pool = [];
    if (!isAdmin || targetRole === "student") pool = students;
    else if (targetRole === "teacher") pool = teachers;
    else pool = [...students, ...teachers];

    if (audienceMode === "department" && selectedDeptId) {
      pool = pool.filter(
        (u) => u.departmentId === selectedDeptId || u.departmentId?._id === selectedDeptId
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      pool = pool.filter(
        (u) =>
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.studentId?.toLowerCase().includes(q) ||
          u.phone?.toLowerCase().includes(q)
      );
    }
    return pool;
  }, [isAdmin, targetRole, students, teachers, audienceMode, selectedDeptId, searchQuery]);

  const finalRecipientIds = useMemo(() => {
    if (audienceMode === "selected") {
      return visibleRoster.filter((u) => selectedIds.has(u._id)).map((u) => u._id);
    }
    return visibleRoster.map((u) => u._id);
  }, [audienceMode, visibleRoster, selectedIds]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (visibleRoster.length === 0) return;
    const allSelected = visibleRoster.every((u) => selectedIds.has(u._id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const u of visibleRoster) {
        if (allSelected) next.delete(u._id);
        else next.add(u._id);
      }
      return next;
    });
  };

  const handleSaveDraft = () => {
    if (!customInstructions.trim()) {
      showNotice("error", "Write an instruction message before saving as a draft.");
      return;
    }
    const label = (campaignTitle || purpose || "Saved Draft").slice(0, 22);
    const updated = [
      { label, purpose, text: customInstructions.trim() },
      ...drafts.filter((d) => d.text !== customInstructions.trim()),
    ].slice(0, 6);
    setDrafts(updated);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    showNotice("success", `Saved "${label}" to quick drafts.`);
  };

  const handleLaunchCampaign = async () => {
    setConfirmOpen(false);
    if (!campaignTitle.trim()) {
      showNotice("error", "Please enter a Campaign Title.");
      return;
    }
    if (finalRecipientIds.length === 0) {
      showNotice("error", "Select at least one recipient.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await aiCallingService.createCampaign({
        title: campaignTitle.trim(),
        purpose,
        recipientIds: finalRecipientIds,
        customInstructions: customInstructions.trim(),
      });
      showNotice(
        "success",
        `Campaign "${campaignTitle.trim()}" started for ${finalRecipientIds.length} recipient(s).`
      );
      setCampaignTitle("");
      setSelectedIds(new Set());
      if (data?._id) setSelectedCampaignId(data._id);
      await loadCampaigns();
    } catch (err) {
      showNotice("error", err?.response?.data?.message || "Failed to launch campaign.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickCall = async (e) => {
    e.preventDefault();
    if (!quickPhone.trim()) {
      showNotice("error", "Enter a phone number for the quick call.");
      return;
    }
    setQuickCalling(true);
    try {
      await aiCallingService.makeTestCall({
        phoneNumber: quickPhone.trim(),
        studentName: quickName.trim() || "Campus Recipient",
        purpose,
        customInstructions: quickMessage.trim() || customInstructions.trim(),
      });
      showNotice("success", `Call initiated to ${quickName.trim() || quickPhone.trim()}.`);
      setQuickName("");
      setQuickPhone("");
      setQuickMessage("");
      await loadCampaigns();
    } catch (err) {
      showNotice("error", err?.response?.data?.message || "Quick call failed.");
    } finally {
      setQuickCalling(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const { data } = await aiCallingService.sync();
      await loadCampaigns();
      showNotice(
        "success",
        `Call statuses synced (${data?.updatedCount ?? data?.updated ?? 0} updated).`
      );
    } catch {
      showNotice("error", "Could not sync call statuses right now.");
    } finally {
      setSyncing(false);
    }
  };

  const selectedCampaign =
    campaigns.find((c) => c._id === selectedCampaignId) || campaigns[0] || null;

  const allCalls = useMemo(() => {
    const rows = [];
    for (const c of campaigns) {
      for (const call of c.calls || []) {
        rows.push({
          ...call,
          campaignTitle: c.title,
          purpose: c.purpose,
        });
      }
    }
    return rows.filter((row) => {
      if (historyStatus !== "all") {
        if (String(row.status || "").toLowerCase() !== historyStatus) return false;
      }
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        return (
          row.studentName?.toLowerCase().includes(q) ||
          row.phoneNumber?.toLowerCase().includes(q) ||
          row.campaignTitle?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, historyStatus, historySearch]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="AI Voice Agent"
        description="Call students or teachers with custom instructions, track live call status, and follow up on missed calls."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-card px-3 py-2 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync Call Status"}
            </button>
            {isAdmin && (
              <a
                href="https://omnidim.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-card px-3 py-2 text-xs font-semibold text-primary hover:bg-surface"
              >
                <span>OmniDimension</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        }
      />

      {/* Notification */}
      {notice && (
        <div
          className={`flex items-center gap-2.5 rounded-md border px-4 py-3 text-sm font-medium ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      {/* 4 Clean Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Calls" value={analytics.totalCalls} icon={Phone} />
        <StatCard
          title="Completed"
          value={analytics.completed}
          icon={CheckCircle2}
          iconClassName="text-success bg-emerald-50"
        />
        <StatCard
          title="Missed / Failed"
          value={analytics.missed}
          icon={XCircle}
          iconClassName="text-danger bg-red-50"
        />
        <StatCard
          title="Active Campaigns"
          value={analytics.activeCampaigns}
          icon={Megaphone}
        />
      </div>

      {/* Simple 2-Tab Navigation */}
      <div className="flex border-b border-line gap-6">
        <button
          type="button"
          onClick={() => setActiveTab("launch")}
          className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "launch"
              ? "border-primary text-primary"
              : "border-transparent text-muted hover:text-ink"
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          Launch &amp; Manage Calls
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "history"
              ? "border-primary text-primary"
              : "border-transparent text-muted hover:text-ink"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Call History &amp; Follow-Up ({allCalls.length})
        </button>
      </div>

      {activeTab === "launch" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT: Simple 2-Step Campaign Builder */}
          <div className="lg:col-span-7 rounded-lg border border-line bg-card p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="text-base font-semibold text-ink">New Voice Call Campaign</h2>
                <p className="text-xs text-muted">
                  1. Pick who to call → 2. Choose or write instructions → 3. Launch
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                {finalRecipientIds.length} selected
              </span>
            </div>

            {/* Step 1: Recipients */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                  1. Who to Call
                </label>
                {isAdmin && (
                  <div className="inline-flex rounded-md border border-line bg-surface p-0.5 text-xs">
                    {[
                      { id: "student", label: "Students" },
                      { id: "teacher", label: "Teachers" },
                      { id: "both", label: "Both" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTargetRole(opt.id);
                          setSelectedIds(new Set());
                        }}
                        className={`px-2.5 py-1 rounded font-medium transition-colors ${
                          targetRole === opt.id
                            ? "bg-primary text-white"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={audienceMode}
                  onChange={(e) => setAudienceMode(e.target.value)}
                  className="px-3 py-2 border border-line rounded-md text-sm bg-surface"
                >
                  <option value="selected">Select Individually</option>
                  {isAdmin && <option value="department">By Department</option>}
                  <option value="all">
                    All {targetRole === "teacher" ? "Teachers" : targetRole === "both" ? "Students & Teachers" : "Students"}
                  </option>
                </select>

                {audienceMode === "department" && isAdmin ? (
                  <select
                    value={selectedDeptId}
                    onChange={(e) => setSelectedDeptId(e.target.value)}
                    className="px-3 py-2 border border-line rounded-md text-sm bg-surface"
                  >
                    <option value="">All Departments</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name, phone, or ID..."
                      className="w-full pl-9 pr-3 py-2 border border-line rounded-md text-sm bg-surface"
                    />
                  </div>
                )}
              </div>

              {audienceMode === "selected" && (
                <div className="rounded-md border border-line bg-surface">
                  <div className="flex items-center justify-between border-b border-line px-3 py-2 text-xs">
                    <span className="text-muted font-medium">
                      Showing {visibleRoster.length} recipient(s)
                    </span>
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="font-semibold text-primary hover:underline"
                    >
                      {visibleRoster.length > 0 && visibleRoster.every((u) => selectedIds.has(u._id))
                        ? "Deselect All"
                        : "Select All"}
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto divide-y divide-line">
                    {loadingRoster ? (
                      <div className="flex items-center justify-center py-6 text-xs text-muted gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading roster...
                      </div>
                    ) : visibleRoster.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted">
                        No matching recipients found.
                      </p>
                    ) : (
                      visibleRoster.map((person) => {
                        const checked = selectedIds.has(person._id);
                        return (
                          <label
                            key={person._id}
                            className="flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-card"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSelect(person._id)}
                                className="rounded border-line text-primary"
                              />
                              <div>
                                <p className="font-medium text-ink">
                                  {person.name}{" "}
                                  <span className="text-[10px] uppercase text-muted">
                                    ({person.role})
                                  </span>
                                </p>
                                <p className="text-[11px] text-muted">
                                  {person.phone || "No phone"} · {person.departmentId?.code || person.email}
                                </p>
                              </div>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Message */}
            <div className="space-y-3 border-t border-line pt-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                2. What the AI Should Say
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  placeholder="Campaign title (e.g. Lab Exam Reminder)"
                  className="px-3 py-2 border border-line rounded-md text-sm bg-surface"
                />
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="px-3 py-2 border border-line rounded-md text-sm bg-surface"
                >
                  <option value="Attendance Reminder">Attendance Reminder</option>
                  <option value="Exam & Timetable Notice">Exam &amp; Timetable Notice</option>
                  <option value="Fee Reminder">Fee Reminder</option>
                  <option value="Faculty Meeting / Notice">Faculty Meeting / Notice</option>
                  <option value="Placement Update">Placement Update</option>
                  <option value="Important Announcement">Important Announcement</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">Quick Instruction Drafts:</span>
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save current as draft
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {drafts.map((d, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setPurpose(d.purpose);
                        setCustomInstructions(d.text);
                        if (!campaignTitle) setCampaignTitle(d.label);
                      }}
                      className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:border-primary hover:text-primary transition-colors"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="Write instructions for the AI voice agent..."
                className="w-full px-3 py-2 border border-line rounded-md text-sm bg-surface"
              />
            </div>

            <button
              type="button"
              disabled={submitting || finalRecipientIds.length === 0}
              onClick={() => setConfirmOpen(true)}
              className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Launching Calls...
                </>
              ) : (
                <>
                  <Phone className="h-4 w-4" />
                  Launch Voice Calls ({finalRecipientIds.length})
                </>
              )}
            </button>
          </div>

          {/* RIGHT: Quick Single Call + Recent Campaigns & Logs */}
          <div className="lg:col-span-5 space-y-5">
            {/* Quick Single Call */}
            <form
              onSubmit={handleQuickCall}
              className="rounded-lg border border-line bg-card p-4 shadow-sm space-y-3"
            >
              <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-primary" />
                Quick Single Call
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="Recipient name"
                  className="px-3 py-1.5 border border-line rounded-md text-xs bg-surface"
                />
                <input
                  type="tel"
                  value={quickPhone}
                  onChange={(e) => setQuickPhone(e.target.value)}
                  placeholder="+91 phone number"
                  className="px-3 py-1.5 border border-line rounded-md text-xs bg-surface"
                />
              </div>
              <input
                type="text"
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
                placeholder="Short message (optional, uses campaign instructions if blank)"
                className="w-full px-3 py-1.5 border border-line rounded-md text-xs bg-surface"
              />
              <button
                type="submit"
                disabled={quickCalling}
                className="w-full rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"
              >
                {quickCalling ? "Dialing..." : "Call Number Now"}
              </button>
            </form>

            {/* Recent Campaigns (max 4 visible, scrollable for rest) */}
            <div className="rounded-lg border border-line bg-card p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" />
                  Recent Campaigns ({campaigns.length})
                </h3>
                {loadingCampaigns && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />}
              </div>

              {campaigns.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted">
                  No campaigns yet. Launch your first voice campaign on the left.
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {campaigns.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => setSelectedCampaignId(c._id)}
                      className={`w-full text-left rounded-md border p-2.5 transition-colors ${
                        selectedCampaign?._id === c._id
                          ? "border-primary bg-primary/5"
                          : "border-line bg-surface hover:bg-card"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-ink truncate">{c.title}</p>
                        <span className="rounded bg-card px-1.5 py-0.5 text-[10px] font-medium border border-line capitalize">
                          {c.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted mt-0.5">
                        {c.purpose} · {c.totalRecipients || c.calls?.length || 0} recipient(s)
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected Campaign Call Logs */}
              {selectedCampaign && (
                <div className="border-t border-line pt-3 space-y-2">
                  <p className="text-xs font-semibold text-ink">
                    Call Logs — {selectedCampaign.title}
                  </p>
                  <div className="max-h-44 overflow-y-auto divide-y divide-line rounded border border-line bg-surface">
                    {(selectedCampaign.calls || []).length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted">No call logs recorded.</p>
                    ) : (
                      selectedCampaign.calls.map((call) => (
                        <div
                          key={call._id}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-medium text-ink">{call.studentName}</p>
                            <p className="text-[11px] text-muted">{call.phoneNumber}</p>
                          </div>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                              call.status
                            )}`}
                          >
                            {call.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: Full Call History & Predictive Risk Follow-Up */
        <div className="space-y-6">
          <div className="rounded-lg border border-line bg-card p-5 shadow-sm space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-primary" />
                All Call Logs ({allCalls.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search name, phone, campaign..."
                  className="px-3 py-1.5 border border-line rounded-md text-xs bg-surface"
                />
                <select
                  value={historyStatus}
                  onChange={(e) => setHistoryStatus(e.target.value)}
                  className="px-3 py-1.5 border border-line rounded-md text-xs bg-surface"
                >
                  <option value="all">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="calling">Calling</option>
                  <option value="no answer">No Answer</option>
                  <option value="hung up">Hung Up</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-muted border-b border-line">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Recipient</th>
                    <th className="px-3 py-2.5 font-semibold">Phone</th>
                    <th className="px-3 py-2.5 font-semibold">Campaign</th>
                    <th className="px-3 py-2.5 font-semibold">Purpose</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {allCalls.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-muted">
                        No call logs match your filter.
                      </td>
                    </tr>
                  ) : (
                    allCalls.slice(0, 50).map((row) => (
                      <tr key={row._id} className="hover:bg-surface/50">
                        <td className="px-3 py-2.5 font-medium text-ink">{row.studentName}</td>
                        <td className="px-3 py-2.5 text-muted">{row.phoneNumber}</td>
                        <td className="px-3 py-2.5 text-ink">{row.campaignTitle}</td>
                        <td className="px-3 py-2.5 text-muted">{row.purpose}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <PredictiveRiskRadar
            showNotice={showNotice}
            onBatchCallTrigger={(ids) =>
              showNotice("success", `Queued ${ids.length} student risk advisory calls!`)
            }
          />
        </div>
      )}

      {/* Clean Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-line bg-card p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-ink">Confirm Voice Call Campaign</h3>
            <p className="text-sm text-muted">
              You are about to place AI voice calls to{" "}
              <span className="font-semibold text-ink">{finalRecipientIds.length}</span>{" "}
              recipient(s) for <span className="font-semibold text-ink">{campaignTitle || purpose}</span>.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-md border border-line px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLaunchCampaign}
                className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
              >
                Confirm &amp; Call
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VoiceAgentPanel;
