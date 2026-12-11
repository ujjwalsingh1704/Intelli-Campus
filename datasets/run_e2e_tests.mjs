import fs from "fs";
import path from "path";

const BASE = "http://localhost:5001/api";

async function timedFetch(url, options = {}) {
  const t0 = performance.now();
  const res = await fetch(url, options);
  const ms = Math.round(performance.now() - t0);
  let data = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    data = await res.json();
  } else {
    data = await res.arrayBuffer();
  }
  return { status: res.status, ok: res.ok, ms, data };
}

async function login(email, password, role) {
  return timedFetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, role }),
  });
}

const results = [];
function record(id, name, passed, ms, details) {
  results.push({ id, name, status: passed ? "PASS" : "FAIL", ms, details });
  console.log(`[${passed ? "PASS" : "FAIL"}] ${id} ${name} (${ms}ms) -> ${details}`);
}

(async () => {
  // TC-01: Health Check
  const health = await timedFetch(`${BASE}/health`);
  record(
    "TC-01",
    "Backend Health & MongoDB Connection",
    health.ok && health.data?.database === "connected",
    health.ms,
    `status=${health.status}, db=${health.data?.database}`
  );

  // TC-02: Role-Based Login (Admin, Teacher, Student)
  const [adminLogin, teacherLogin, studentLogin] = await Promise.all([
    login("admin@campus.edu", "admin123", "admin"),
    login("teacher@campus.edu", "teacher123", "teacher"),
    login("student@campus.edu", "student123", "student"),
  ]);
  const allLoggedIn = Boolean(adminLogin.data?.token && teacherLogin.data?.token && studentLogin.data?.token);
  record(
    "TC-02",
    "Multi-Role JWT Authentication (Admin/Teacher/Student)",
    allLoggedIn,
    Math.max(adminLogin.ms, teacherLogin.ms, studentLogin.ms),
    `admin=${Boolean(adminLogin.data?.token)}, teacher=${Boolean(teacherLogin.data?.token)}, student=${Boolean(studentLogin.data?.token)}`
  );

  const adminH = { Authorization: `Bearer ${adminLogin.data.token}` };
  const adminJsonH = { ...adminH, "Content-Type": "application/json" };
  const teacherH = { Authorization: `Bearer ${teacherLogin.data.token}` };
  const studentH = { Authorization: `Bearer ${studentLogin.data.token}` };

  // Seed helpful Departments (ECE, AIML) if missing
  const deptListRes = await timedFetch(`${BASE}/departments`, { headers: adminH });
  const existingCodes = new Set((deptListRes.data || []).map((d) => d.code));
  for (const dept of [
    { name: "Electronics & Communication", code: "ECE" },
    { name: "AI & Machine Learning", code: "AIML" },
  ]) {
    if (!existingCodes.has(dept.code)) {
      await timedFetch(`${BASE}/departments`, {
        method: "POST",
        headers: adminJsonH,
        body: JSON.stringify(dept),
      });
    }
  }
  const deptsAfter = await timedFetch(`${BASE}/departments`, { headers: adminH });
  record(
    "TC-03",
    "Department Management & Listing",
    deptsAfter.ok && deptsAfter.data.length >= 2,
    deptsAfter.ms,
    `departments=${deptsAfter.data.map((d) => d.code).join(", ")}`
  );

  // TC-04: CSV Auto-Fill Document Parser
  const csvBuf = fs.readFileSync(path.resolve("datasets/mse2_exam_schedule.csv"));
  const parseFd = new FormData();
  parseFd.append("document", new Blob([csvBuf], { type: "text/csv" }), "mse2_exam_schedule.csv");
  const parseRes = await timedFetch(`${BASE}/events/parse-document`, {
    method: "POST",
    headers: adminH,
    body: parseFd,
  });
  const ext = parseRes.data?.extractedDetails;
  record(
    "TC-04",
    "CSV Auto-Fill Extraction (parse-document)",
    parseRes.ok && Boolean(ext?.title) && Boolean(parseRes.data?.scheduleTable?.rows?.length),
    parseRes.ms,
    `title="${ext?.title}", rows=${parseRes.data?.scheduleTable?.rows?.length || 0}`
  );

  // Seed MSE-2 Exam Event from CSV if not already created
  const evListBefore = await timedFetch(`${BASE}/events`, { headers: adminH });
  const alreadyHasMse = (evListBefore.data || []).some((e) => e.title === ext?.title);
  if (!alreadyHasMse && ext?.title) {
    await timedFetch(`${BASE}/events`, {
      method: "POST",
      headers: adminJsonH,
      body: JSON.stringify({
        title: ext.title,
        description: ext.description || "MSE-2 Theory Examination Schedule",
        date: ext.date || "2026-12-19",
        time: ext.time || "09:30",
        durationMinutes: 90,
        venue: ext.venue || "Main Exam Block - Rooms 301-304",
        priority: "High",
        category: "Exams",
        scope: "campus",
        targetAudience: "both",
        callTarget: "none",
        reminderEnabled: false,
        scheduleTable: parseRes.data.scheduleTable,
      }),
    });
  }

  // TC-05: Event Audience Isolation (teacher-only vs student-only)
  const evT = await timedFetch(`${BASE}/events`, {
    method: "POST",
    headers: adminJsonH,
    body: JSON.stringify({
      title: "Faculty Evaluation Panel (QA)",
      description: "Internal faculty review",
      date: "2026-12-27T00:00:00.000Z",
      time: "15:00",
      durationMinutes: 45,
      venue: "Conference Room B",
      priority: "Medium",
      category: "Academic",
      scope: "campus",
      targetAudience: "teacher",
      callTarget: "none",
      reminderEnabled: false,
    }),
  });
  const [tEvs, sEvs] = await Promise.all([
    timedFetch(`${BASE}/events`, { headers: teacherH }),
    timedFetch(`${BASE}/events`, { headers: studentH }),
  ]);
  const teacherSeesT = (tEvs.data || []).some((e) => e._id === evT.data?._id);
  const studentBlockedT = !(sEvs.data || []).some((e) => e._id === evT.data?._id);
  if (evT.data?._id) {
    await timedFetch(`${BASE}/events/${evT.data._id}`, { method: "DELETE", headers: adminH });
  }
  record(
    "TC-05",
    "Announcement Audience Isolation (Teacher-Only Event)",
    teacherSeesT && studentBlockedT,
    Math.max(tEvs.ms, sEvs.ms),
    `teacherSees=${teacherSeesT}, studentHidden=${studentBlockedT}`
  );

  // TC-06: Upload Student & Teacher Timetable PDFs + Verify Grid Parsing & Strict Isolation
  const stuPdfBuf = fs.readFileSync(path.resolve("datasets/student_weekly_timetable.pdf"));
  const teachPdfBuf = fs.readFileSync(path.resolve("datasets/teacher_weekly_timetable.pdf"));

  const upStuFd = new FormData();
  upStuFd.append("targetRole", "student");
  upStuFd.append("title", "Student Weekly Class Timetable (VII Sem)");
  upStuFd.append("subtitle", "CS & ECE · 9:00 AM – 3:25 PM");
  upStuFd.append("document", new Blob([stuPdfBuf], { type: "application/pdf" }), "student_weekly_timetable.pdf");

  const upTeachFd = new FormData();
  upTeachFd.append("targetRole", "teacher");
  upTeachFd.append("title", "Class Teacher Teaching Timetable");
  upTeachFd.append("subtitle", "Faculty Schedule · Odd Semester 2026");
  upTeachFd.append("document", new Blob([teachPdfBuf], { type: "application/pdf" }), "teacher_weekly_timetable.pdf");

  const [stuTtRes, teachTtRes] = await Promise.all([
    timedFetch(`${BASE}/timetables`, { method: "POST", headers: adminH, body: upStuFd }),
    timedFetch(`${BASE}/timetables`, { method: "POST", headers: adminH, body: upTeachFd }),
  ]);

  const [stuTtList, teachTtList, crossDoc1, crossDoc2] = await Promise.all([
    timedFetch(`${BASE}/timetables`, { headers: studentH }),
    timedFetch(`${BASE}/timetables`, { headers: teacherH }),
    timedFetch(`${BASE}/timetables/${teachTtRes.data?._id}/document`, { headers: studentH }),
    timedFetch(`${BASE}/timetables/${stuTtRes.data?._id}/document`, { headers: teacherH }),
  ]);

  const ttIsolated =
    stuTtList.data?.every((t) => t.targetRole === "student") &&
    teachTtList.data?.every((t) => t.targetRole === "teacher") &&
    crossDoc1.status === 403 &&
    crossDoc2.status === 403;

  record(
    "TC-06",
    "Separate Student & Teacher PDF Timetables + Role Isolation",
    stuTtRes.ok && teachTtRes.ok && ttIsolated,
    Math.max(stuTtRes.ms, teachTtRes.ms),
    `studentRows=${stuTtRes.data?.grid?.rows?.length || 0}, teacherRows=${teachTtRes.data?.grid?.rows?.length || 0}, crossAccess=403`
  );

  // TC-07: AI Voice Agent Campaign (Students + Teachers) & Call Log Sync
  const [stuUsers, teachUsers] = await Promise.all([
    timedFetch(`${BASE}/admin/users?role=student`, { headers: adminH }),
    timedFetch(`${BASE}/admin/users?role=teacher`, { headers: adminH }),
  ]);
  const campRes = await timedFetch(`${BASE}/ai-calling/campaign`, {
    method: "POST",
    headers: adminJsonH,
    body: JSON.stringify({
      title: "MSE-2 Exam & Faculty Briefing Alert",
      purpose: "Exam & Timetable Notice",
      priority: "Low",
      recipientIds: [stuUsers.data[0]._id, teachUsers.data[0]._id],
      customInstructions: "Reminder: MSE-2 timetable and faculty schedule have been published on Intelli Campus.",
    }),
  });
  const campDetail = await timedFetch(`${BASE}/ai-calling/campaigns/${campRes.data?._id}`, { headers: adminH });
  const syncRes = await timedFetch(`${BASE}/ai-calling/sync`, { method: "POST", headers: adminJsonH, body: "{}" });
  record(
    "TC-07",
    "AI Voice Campaign (Student + Teacher) & Live Sync",
    campRes.status === 201 && (campDetail.data?.logs?.length || 0) === 2 && syncRes.ok,
    campRes.ms + syncRes.ms,
    `campaignStatus=${campRes.status}, logs=${campDetail.data?.logs?.length}, syncChecked=${syncRes.data?.checked}`
  );

  // TC-08: Clubs & Recruitment Endpoint
  const clubsRes = await timedFetch(`${BASE}/clubs`, { headers: studentH });
  record(
    "TC-08",
    "Clubs, Club Events & Recruitment Visibility",
    clubsRes.ok && Array.isArray(clubsRes.data),
    clubsRes.ms,
    `clubsCount=${clubsRes.data?.length || 0}`
  );

  // TC-09: Admin Analytics & Channel Effectiveness
  const [analyticsRes, channelRes] = await Promise.all([
    timedFetch(`${BASE}/admin/analytics`, { headers: adminH }),
    timedFetch(`${BASE}/admin/analytics/channel-effectiveness`, { headers: adminH }),
  ]);
  record(
    "TC-09",
    "Platform Analytics & Channel Effectiveness API",
    analyticsRes.ok && channelRes.ok,
    Math.max(analyticsRes.ms, channelRes.ms),
    `eventParticipation=${analyticsRes.data?.eventParticipation}%, channelsLoaded=${channelRes.ok}`
  );

  // TC-10: Gather Final Live Platform Snapshot for Report & PPT
  const [allEventsFinal, allCampaignsFinal] = await Promise.all([
    timedFetch(`${BASE}/events`, { headers: adminH }),
    timedFetch(`${BASE}/ai-calling/campaigns`, { headers: adminH }),
  ]);

  const summary = {
    executedAt: new Date().toISOString(),
    totalTests: results.length,
    passed: results.filter((r) => r.status === "PASS").length,
    failed: results.filter((r) => r.status === "FAIL").length,
    avgResponseMs: Math.round(results.reduce((s, r) => s + r.ms, 0) / results.length),
    livePlatformMetrics: {
      totalStudents: stuUsers.data.length,
      totalTeachers: teachUsers.data.length,
      totalDepartments: deptsAfter.data.length,
      departmentCodes: deptsAfter.data.map((d) => d.code),
      totalEvents: allEventsFinal.data.length,
      totalClubs: clubsRes.data.length,
      totalVoiceCampaigns: allCampaignsFinal.data.length,
      activeTimetables: {
        studentTitle: stuTtRes.data?.title,
        studentGridRows: stuTtRes.data?.grid?.rows?.length || 0,
        teacherTitle: teachTtRes.data?.title,
        teacherGridRows: teachTtRes.data?.grid?.rows?.length || 0,
      },
      eventParticipationPct: analyticsRes.data?.eventParticipation,
      attendanceTrendPct: analyticsRes.data?.attendanceTrend,
    },
    testCases: results,
  };

  fs.writeFileSync("datasets/report_metrics.json", JSON.stringify(summary, null, 2));
  console.log("\nSaved datasets/report_metrics.json");
  console.log(`Summary: ${summary.passed}/${summary.totalTests} passed, avg latency ${summary.avgResponseMs}ms`);
})();
