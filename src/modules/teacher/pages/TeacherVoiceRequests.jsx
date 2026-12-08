import { useEffect, useState } from "react";
import {
  Phone,
  PhoneCall,
  PhoneMissed,
  Users,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  AlertCircle,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { Badge } from "../../../shared/components/Badge";
import { teacherService } from "../services/teacherService";
import { aiCallingService, analyticsService, eventService } from "../../../shared/services/campusService";
import { ChannelEffectivenessChart } from "../../../shared/components/ChannelEffectivenessChart";

const PURPOSES = [
  "Attendance Reminder",
  "Assignment Reminder",
  "Important Announcement",
  "Placement Reminder",
  "Parent Notification",
  "Custom Message",
];

const DEFAULT_DRAFTS = [
  {
    id: "draft-1",
    title: "Low Attendance Alert (<85%)",
    purpose: "Attendance Reminder",
    text: "Inform the student that their current attendance is below 85% and advise them to attend all upcoming classes regularly to stay eligible for SEE.",
  },
  {
    id: "draft-2",
    title: "MSE-2 Exam Reminder",
    purpose: "Important Announcement",
    text: "Remind the student about the upcoming MSE-2 Theory Exam schedule and instruct them to report 15 minutes early with their college ID card.",
  },
  {
    id: "draft-3",
    title: "Lab Exam & Record Submission",
    purpose: "Important Announcement",
    text: "Remind the student to bring their signed observation book and certified lab record for the 22ECL75 Power Electronics Lab Exam.",
  },
  {
    id: "draft-4",
    title: "Assignment Deadline Follow-up",
    purpose: "Assignment Reminder",
    text: "Remind the student to upload their pending unit assignment PDF on the portal before the submission deadline tonight.",
  },
  {
    id: "draft-5",
    title: "Project Phase-I Review",
    purpose: "Important Announcement",
    text: "Inform the student about the 22ECP77 Project Phase-I review and ask them to bring their synopsis and prototype demo.",
  },
];

const DRAFTS_STORAGE_KEY = "ic_teacher_voice_drafts";

function loadStoredDrafts() {
  try {
    const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DRAFTS;
  } catch {
    return DEFAULT_DRAFTS;
  }
}

function statusVariant(status) {
  if (status === "Completed") return "success";
  if (status === "Calling" || status === "Pending") return "primary";
  if (status === "No Answer" || status === "Hung Up" || status === "Failed") return "danger";
  return "neutral";
}

function formatCallStatusLabel(status) {
  if (status === "Completed") return "Complete";
  return status;
}

export default function TeacherVoiceRequests() {
  const [students, setStudents] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [campaignLogs, setCampaignLogs] = useState([]);
  const [unansweredCalls, setUnansweredCalls] = useState([]);
  const [studentEffectiveness, setStudentEffectiveness] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  // Single quick call state
  const [quickStudentId, setQuickStudentId] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickName, setQuickName] = useState("");
  const [quickPurpose, setQuickPurpose] = useState("Important Announcement");
  const [quickInstructions, setQuickInstructions] = useState("");
  const [dialingSingle, setDialingSingle] = useState(false);

  // Campaign state
  const [campaignTitle, setCampaignTitle] = useState("");
  const [campaignPurpose, setCampaignPurpose] = useState("Attendance Reminder");
  const [campaignInstructions, setCampaignInstructions] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [launchingCampaign, setLaunchingCampaign] = useState(false);

  // Draft custom instructions state
  const [drafts, setDrafts] = useState(() => loadStoredDrafts());
  const [newDraftTitle, setNewDraftTitle] = useState("");
  const [newDraftText, setNewDraftText] = useState("");

  const saveDrafts = (next) => {
    setDrafts(next);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddDraft = (e) => {
    e.preventDefault();
    if (!newDraftTitle.trim() || !newDraftText.trim()) return;
    const next = [
      {
        id: `draft-${Date.now()}`,
        title: newDraftTitle.trim(),
        purpose: "Custom Message",
        text: newDraftText.trim(),
      },
      ...drafts,
    ];
    saveDrafts(next);
    setNewDraftTitle("");
    setNewDraftText("");
    showNotice("success", "Custom instruction saved to drafts.");
  };

  const handleDeleteDraft = (id) => {
    saveDrafts(drafts.filter((d) => d.id !== id));
  };

  const showNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      await aiCallingService.sync().catch(() => {});
      const [studentsRes, campaignsRes, unansweredRes, effRes] = await Promise.all([
        teacherService.getStudents(),
        aiCallingService.getCampaigns(),
        eventService.getUnansweredCalls(),
        analyticsService.getChannelEffectiveness().catch(() => ({ data: { perStudent: [] } })),
      ]);
      const studentList = Array.isArray(studentsRes.data) ? studentsRes.data : [];
      const campaignList = Array.isArray(campaignsRes.data) ? campaignsRes.data : [];
      setStudents(studentList);
      setCampaigns(campaignList);
      setUnansweredCalls(Array.isArray(unansweredRes.data) ? unansweredRes.data : []);
      setStudentEffectiveness(Array.isArray(effRes?.data?.perStudent) ? effRes.data.perStudent : []);

      if (campaignList.length > 0) {
        const targetId = selectedCampaign?._id || campaignList[0]._id;
        await loadCampaignDetails(targetId);
      } else {
        setSelectedCampaign(null);
        setCampaignLogs([]);
      }
    } catch (err) {
      console.error("Failed to load voice requests:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadCampaignDetails = async (id) => {
    try {
      const { data } = await aiCallingService.getCampaignDetails(id);
      setSelectedCampaign(data.campaign);
      setCampaignLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch {
      setCampaignLogs([]);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const hasActive = campaignLogs.some(
      (l) => l.status === "Calling" || l.status === "Pending"
    );
    if (!hasActive || !selectedCampaign?._id) return;
    const timer = setInterval(async () => {
      const { data } = await aiCallingService
        .sync({ campaignId: selectedCampaign._id })
        .catch(() => ({ data: {} }));
      if (data?.updatedCount > 0) {
        await loadAll();
      } else {
        await loadCampaignDetails(selectedCampaign._id);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [campaignLogs, selectedCampaign?._id]);

  const handleSelectQuickStudent = (id) => {
    setQuickStudentId(id);
    const s = students.find((st) => st._id === id);
    if (s) {
      setQuickName(s.name || "");
      setQuickPhone(s.phone || "");
    }
  };

  const handleSingleCall = async (e) => {
    e.preventDefault();
    if (!quickPhone || !quickName) {
      showNotice("error", "Student name and phone number are required.");
      return;
    }
    setDialingSingle(true);
    try {
      const { data } = await aiCallingService.makeTestCall({
        studentId: quickStudentId || undefined,
        phoneNumber: quickPhone,
        studentName: quickName,
        purpose: quickPurpose,
        customInstructions: quickInstructions || `${quickPurpose} from your professor.`,
      });
      showNotice("success", data.message || `Call dispatched to ${quickName} (${quickPhone}).`);
      await loadAll();
      if (data.campaignId) {
        await loadCampaignDetails(data.campaignId);
      }
    } catch (err) {
      showNotice("error", err?.response?.data?.message || "Failed to dispatch call.");
    } finally {
      setDialingSingle(false);
    }
  };

  const toggleStudent = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllStudents = () => {
    if (selectedIds.size === students.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(students.map((s) => s._id)));
    }
  };

  const handleLaunchCampaign = async (e) => {
    e.preventDefault();
    if (!campaignTitle.trim() || selectedIds.size === 0) {
      showNotice("error", "Enter a campaign title and select at least one student.");
      return;
    }
    setLaunchingCampaign(true);
    try {
      const { data: created } = await aiCallingService.createCampaign({
        title: campaignTitle.trim(),
        purpose: campaignPurpose,
        recipientIds: Array.from(selectedIds),
        customInstructions: campaignInstructions,
      });
      showNotice("success", `Campaign "${created.title}" launched for ${created.totalRecipients} student(s).`);
      setCampaignTitle("");
      setCampaignInstructions("");
      setSelectedIds(new Set());
      await loadAll();
      if (created?._id) await loadCampaignDetails(created._id);
    } catch (err) {
      showNotice("error", err?.response?.data?.message || "Failed to launch campaign.");
    } finally {
      setLaunchingCampaign(false);
    }
  };

  const handleRetryCall = async (studentName, phoneNumber) => {
    try {
      const { data } = await aiCallingService.makeTestCall({
        phoneNumber,
        studentName,
        purpose: "Important Announcement",
        customInstructions: "Follow-up call regarding your missed campus reminder.",
      });
      showNotice("success", data.message || `Retry call dispatched to ${studentName}.`);
    } catch (err) {
      showNotice("error", err?.response?.data?.message || "Retry failed.");
    }
  };

  const handleSendNudge = async (studentId, eventId, channel) => {
    try {
      const { data } = await eventService.sendNudge({ studentId, eventId, channel });
      showNotice("success", data.message || "Alternative nudge sent!");
    } catch (err) {
      showNotice("error", err?.response?.data?.message || "Failed to send nudge.");
    }
  };

  const totalRecipients = campaigns.reduce((sum, c) => sum + (c.totalRecipients || 0), 0);
  const answeredCount = campaignLogs.filter((l) => l.status === "Completed").length;

  const unansweredByStudent = Object.values(
    unansweredCalls.reduce((acc, log) => {
      const sid = log.studentId?._id || log.phoneNumber || log.studentName;
      if (!acc[sid]) {
        const eff = studentEffectiveness.find((e) => e.studentId === log.studentId?._id);
        acc[sid] = {
          key: sid,
          studentName: log.studentName || log.studentId?.name || "Student",
          rollNumber: log.studentId?.studentId || eff?.rollNumber || "—",
          phoneNumber: log.phoneNumber,
          missedCount: 0,
          attemptsMade: 0,
          maxAttempts: 0,
          lastEvent: log.eventId?.title || "Event Reminder",
          lastEventId: log.eventId?._id || null,
          studentObjectId: log.studentId?._id || log.studentId || null,
          lastStatus: log.status,
          callRate: eff?.callRate ?? 0,
          whatsappRate: eff?.whatsappRate ?? null,
          emailRate: eff?.emailRate ?? null,
          recommendedChannel: eff?.recommendedChannel || "SMS / Alert",
        };
      }
      acc[sid].missedCount += 1;
      acc[sid].attemptsMade += log.attemptsMade || 0;
      acc[sid].maxAttempts += log.maxAttempts || 1;
      return acc;
    }, {})
  );

  return (
    <TeacherLayout title="Voice Requests">
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <PageHeader
            title="OmniDimension Voice Requests"
            description="Dispatch outbound AI voice calls to students, launch batch reminders, and follow up on missed calls."
          />
          <Button variant="secondary" onClick={loadAll} disabled={loading} className="gap-2 self-start">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {notice && (
          <div
            className={`rounded-md border px-4 py-3 text-sm flex items-center gap-2 ${
              notice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            {notice.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Live Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600"><Phone className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-ink">{campaigns.length}</p>
              <p className="text-xs text-muted">Voice Campaigns</p>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600"><Users className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-ink">{totalRecipients}</p>
              <p className="text-xs text-muted">Calls Dispatched</p>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle2 className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-ink">{answeredCount}</p>
              <p className="text-xs text-muted">Answered (Selected)</p>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-2.5 rounded-lg bg-rose-50 text-rose-600"><PhoneMissed className="w-5 h-5" /></div>
            <div>
              <p className="text-2xl font-bold text-ink">{unansweredCalls.length}</p>
              <p className="text-xs text-muted">Unanswered Event Calls</p>
            </div>
          </Card>
        </div>

        {/* Forms Row: Quick Single Call + Batch Campaign */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Quick Single Call */}
          <Card padding="lg">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2 mb-4">
              <PhoneCall className="w-4 h-4 text-primary" />
              Quick Outbound Call
            </h2>
            <form onSubmit={handleSingleCall} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">
                  Select Student (Optional)
                </label>
                <select
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                  value={quickStudentId}
                  onChange={(e) => handleSelectQuickStudent(e.target.value)}
                >
                  <option value="">— Enter manually or pick a student —</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.phone || "No phone"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Student Name"
                  required
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="Ujjwal Singh"
                />
                <Input
                  label="Phone Number"
                  required
                  value={quickPhone}
                  onChange={(e) => setQuickPhone(e.target.value)}
                  placeholder="+918709738060"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Purpose</label>
                <select
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                  value={quickPurpose}
                  onChange={(e) => setQuickPurpose(e.target.value)}
                >
                  {PURPOSES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">
                  Custom Instructions
                </label>
                <textarea
                  rows={2}
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                  value={quickInstructions}
                  onChange={(e) => setQuickInstructions(e.target.value)}
                  placeholder="What should the AI voice agent tell the student?"
                />
              </div>

              <Button type="submit" isLoading={dialingSingle} className="w-full gap-2">
                <PhoneCall className="w-4 h-4" />
                Dispatch OmniDimension Call
              </Button>
            </form>
          </Card>

          {/* Batch Campaign */}
          <Card padding="lg">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2 mb-4">
              <Send className="w-4 h-4 text-primary" />
              Launch Student Call Campaign
            </h2>
            <form onSubmit={handleLaunchCampaign} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Campaign Title"
                  required
                  value={campaignTitle}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  placeholder="e.g. Lab Attendance Alert"
                />
                <div>
                  <label className="block text-sm font-medium text-ink mb-1.5">Purpose</label>
                  <select
                    className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                    value={campaignPurpose}
                    onChange={(e) => setCampaignPurpose(e.target.value)}
                  >
                    {PURPOSES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-ink">
                    Target Students ({selectedIds.size}/{students.length})
                  </label>
                  <button
                    type="button"
                    onClick={toggleAllStudents}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    {selectedIds.size === students.length ? "Clear all" : "Select all"}
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto rounded-md border border-line divide-y divide-line">
                  {students.length === 0 ? (
                    <p className="p-3 text-xs text-muted">No students found in your department.</p>
                  ) : (
                    students.map((s) => (
                      <label
                        key={s._id}
                        className="flex items-center justify-between px-3 py-2 text-xs hover:bg-surface cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(s._id)}
                            onChange={() => toggleStudent(s._id)}
                            className="rounded border-line text-primary"
                          />
                          <span className="font-medium text-ink">{s.name}</span>
                          <span className="text-muted">{s.studentId || ""}</span>
                        </div>
                        <span className="font-mono text-muted">{s.phone || "No phone"}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Instructions</label>
                <textarea
                  rows={2}
                  className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                  value={campaignInstructions}
                  onChange={(e) => setCampaignInstructions(e.target.value)}
                  placeholder="Optional script or reminder details..."
                />
              </div>

              <Button type="submit" isLoading={launchingCampaign} className="w-full gap-2">
                <Send className="w-4 h-4" />
                Start Campaign
              </Button>
            </form>
          </Card>
        </div>

        {/* Draft Custom Instructions (5 Pre-written + Custom Save) */}
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Draft Custom Instructions ({drafts.length})
              </h2>
              <p className="text-xs text-muted">
                Pre-written faculty scripts. Click to load into Quick Call or Campaign, or save your own drafts.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddDraft} className="grid gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={newDraftTitle}
              onChange={(e) => setNewDraftTitle(e.target.value)}
              placeholder="Draft title (e.g. Lab Viva)"
              className="rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-primary focus:outline-none"
            />
            <input
              type="text"
              value={newDraftText}
              onChange={(e) => setNewDraftText(e.target.value)}
              placeholder="Write custom instruction for AI voice agent..."
              className="sm:col-span-2 rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-primary focus:outline-none"
            />
            <Button type="submit" size="sm" variant="secondary" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Save Draft
            </Button>
          </form>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {drafts.map((d) => (
              <div
                key={d.id}
                className="flex flex-col justify-between rounded-lg border border-line bg-surface p-3.5 space-y-2.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-ink">{d.title}</p>
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(d.id)}
                      className="text-muted hover:text-rose-600"
                      title="Delete draft"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted line-clamp-3">
                    {d.text}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1 border-t border-line">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickInstructions(d.text);
                      if (d.purpose && PURPOSES.includes(d.purpose)) {
                        setQuickPurpose(d.purpose);
                      }
                      showNotice("success", `Loaded "${d.title}" into Quick Outbound Call.`);
                    }}
                    className="flex-1 rounded border border-primary/30 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/15"
                  >
                    Use in Quick Call
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCampaignInstructions(d.text);
                      if (d.purpose && PURPOSES.includes(d.purpose)) {
                        setCampaignPurpose(d.purpose);
                      }
                      showNotice("success", `Loaded "${d.title}" into Campaign.`);
                    }}
                    className="flex-1 rounded border border-line bg-card px-2 py-1 text-[11px] font-semibold text-ink hover:bg-surface"
                  >
                    Use in Campaign
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Channel Effectiveness & Per-Student Recommendations */}
        <ChannelEffectivenessChart />

        {/* Unanswered Student Stats */}
        <Card padding="lg">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2 mb-4">
            <PhoneMissed className="w-4 h-4 text-danger" />
            Students Who Didn&apos;t Answer Calls ({unansweredByStudent.length})
          </h2>
          {unansweredByStudent.length === 0 ? (
            <p className="text-xs text-muted">
              No unanswered calls recorded yet. Once an event or campaign call goes unanswered, student stats and recommended alternative channels will appear here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-line text-muted uppercase">
                  <tr>
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 px-3">Phone</th>
                    <th className="py-2 px-3">Missed Calls</th>
                    <th className="py-2 px-3">Attempts</th>
                    <th className="py-2 px-3">Last Missed Event</th>
                    <th className="py-2 px-3">Call Pick-Up</th>
                    <th className="py-2 px-3">Recommended</th>
                    <th className="py-2 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {unansweredByStudent.map((st) => (
                    <tr key={st.key} className="hover:bg-surface">
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-ink">{st.studentName}</p>
                        <p className="text-[11px] text-muted">{st.rollNumber}</p>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-muted">{st.phoneNumber}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant="danger">{st.missedCount} missed</Badge>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-ink">
                        {st.attemptsMade}/{st.maxAttempts}
                      </td>
                      <td className="py-2.5 px-3 text-ink">{st.lastEvent}</td>
                      <td className="py-2.5 px-3 font-mono text-rose-600 font-semibold">
                        {st.callRate}%
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant="success">{st.recommendedChannel}</Badge>
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {st.studentObjectId && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleSendNudge(st.studentObjectId, st.lastEventId, st.recommendedChannel)}
                              className="gap-1"
                            >
                              <Send className="w-3.5 h-3.5" /> Nudge
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleRetryCall(st.studentName, st.phoneNumber)}
                            className="gap-1"
                          >
                            <PhoneCall className="w-3.5 h-3.5" /> Retry
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Unanswered Event Calls */}
        {unansweredCalls.length > 0 && (
          <Card padding="lg">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2 mb-4">
              <PhoneMissed className="w-4 h-4 text-danger" />
              Unanswered Event Calls ({unansweredCalls.length})
            </h2>
            <div className="divide-y divide-line">
              {unansweredCalls.map((log) => (
                <div key={log._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {log.studentName} <span className="font-mono text-xs text-muted">({log.phoneNumber})</span>
                    </p>
                    <p className="text-xs text-muted">
                      {log.eventId?.title || "Event Reminder"} · {log.attemptsMade}/{log.maxAttempts} attempts · {log.outcome}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusVariant(log.status)}>
                      {formatCallStatusLabel(log.status)}
                    </Badge>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleRetryCall(log.studentName, log.phoneNumber)}
                      className="gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5" /> Retry
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Campaign History & Logs */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card padding="lg" className="lg:col-span-1">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-muted" />
              Recent Campaigns
            </h2>
            {campaigns.length === 0 ? (
              <p className="text-xs text-muted">No campaigns launched yet.</p>
            ) : (
              <div className="space-y-2 max-h-[296px] overflow-y-auto pr-1">
                {campaigns.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => loadCampaignDetails(c._id)}
                    className={`w-full text-left rounded-md border p-3 transition-colors ${
                      selectedCampaign?._id === c._id
                        ? "border-primary bg-primary/5"
                        : "border-line hover:bg-surface"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink truncate">{c.title}</p>
                      <Badge variant={c.status === "completed" ? "success" : "primary"}>{c.status}</Badge>
                    </div>
                    <p className="text-xs text-muted mt-1">
                      {c.purpose} · {c.totalRecipients} recipient(s)
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card padding="lg" className="lg:col-span-2">
            <h2 className="text-base font-semibold text-ink mb-3">
              {selectedCampaign ? `Call Logs — ${selectedCampaign.title}` : "Call Logs"}
            </h2>
            {campaignLogs.length === 0 ? (
              <p className="text-xs text-muted">Select a campaign to inspect per-student call outcomes.</p>
            ) : (
              <div className="divide-y divide-line max-h-80 overflow-y-auto">
                {campaignLogs.map((log) => (
                  <div key={log._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {log.studentName} <span className="font-mono text-xs text-muted">({log.phoneNumber})</span>
                      </p>
                      <p className="text-xs text-muted">{log.outcome || "No outcome recorded yet"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant(log.status)}>
                        {formatCallStatusLabel(log.status)}
                      </Badge>
                      {(log.status === "No Answer" || log.status === "Hung Up" || log.status === "Failed") && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleRetryCall(log.studentName, log.phoneNumber)}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </TeacherLayout>
  );
}
