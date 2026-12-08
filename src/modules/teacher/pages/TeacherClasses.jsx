import React, { useState, useEffect } from "react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Users, BookOpen, Calendar, MapPin, Loader2, X, User, RefreshCw, PlusCircle, Check, KeyRound, Upload, FileText } from "lucide-react";

const createEmptyUnits = () =>
  Array.from({ length: 5 }, (_, idx) => ({
    id: `u${idx + 1}`,
    title: `Unit ${idx + 1}`,
    meta: `Lecture Hours: 8 | CO: ${idx + 1}`,
    content: "",
  }));

export default function TeacherClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClassRoster, setSelectedClassRoster] = useState(null);
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState(null);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendanceStatuses, setAttendanceStatuses] = useState({});
  const [attendanceHistory, setAttendanceHistory] = useState({});
  const [savingAttendance, setSavingAttendance] = useState(false);

  const [form, setForm] = useState({
    code: "",
    title: "",
    description: "",
    instructorName: "",
    cabin: "326, ECE Block",
    schedule: "Mon/Wed 10:00 AM",
    capacity: "60",
    enrollmentKey: "",
    academicYear: "2026_27",
    semester: "7",
    batch: "ECE",
    prerequisites: "",
    courseOutcomesText: "",
    units: createEmptyUnits(),
  });
  const [activeUnitTab, setActiveUnitTab] = useState(0);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState("");

  const DEMO_COURSE_PAYLOAD = {
    code: "22ECG73",
    title: "Information Theory and Coding",
    description:
      "Covers entropy, source coding (Huffman, Shannon-Fano), channel capacity, linear block codes, cyclic codes, and convolutional coding.",
    cabin: "326, ECE Block",
    schedule: "Mon 11:00, Wed 11:00, Fri 10:05, Sat 1:30",
    capacity: "60",
    enrollmentKey: "ITC2026",
    academicYear: "2026_27",
    semester: "7",
    batch: "ECE",
    prerequisites: "Probability Theory & Signals and Systems",
    courseOutcomesText: [
      "CO1: Compute entropy, mutual information, and source coding efficiency.",
      "CO2: Design optimal variable-length codes using Huffman and Lempel-Ziv.",
      "CO3: Analyze discrete memoryless channel capacity and Shannon limit.",
      "CO4: Construct and decode linear block and cyclic error-correcting codes.",
      "CO5: Apply convolutional codes and Viterbi decoding for reliable links.",
    ].join("\n"),
    units: [
      { id: "u1", title: "Unit 1: Information Measure & Entropy", meta: "Lecture Hours: 8 | CO: 1", content: "Self-information, entropy, joint/conditional entropy, mutual information, and Markov sources." },
      { id: "u2", title: "Unit 2: Source Coding Theorems", meta: "Lecture Hours: 8 | CO: 2", content: "Kraft inequality, Shannon-Fano coding, Huffman coding, and LZ77/LZW compression." },
      { id: "u3", title: "Unit 3: Channel Capacity & Coding", meta: "Lecture Hours: 8 | CO: 3", content: "DMC models, symmetric channels, Shannon-Hartley theorem, and bandwidth-SNR tradeoff." },
      { id: "u4", title: "Unit 4: Linear Block & Cyclic Codes", meta: "Lecture Hours: 8 | CO: 4", content: "Generator/parity-check matrices, syndrome decoding, Hamming codes, and CRC/BCH codes." },
      { id: "u5", title: "Unit 5: Convolutional Codes", meta: "Lecture Hours: 8 | CO: 5", content: "State diagrams, trellis representation, Viterbi algorithm, and turbo/LDPC overview." },
    ],
  };

  const handleCreateDemoCourse = async () => {
    setCreating(true);
    try {
      const courseOutcomes = DEMO_COURSE_PAYLOAD.courseOutcomesText
        .split(/\r?\n/)
        .filter(Boolean);
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}`,
        },
        body: JSON.stringify({
          ...DEMO_COURSE_PAYLOAD,
          room: DEMO_COURSE_PAYLOAD.cabin,
          courseOutcomes,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Could not create demo course");
      }
      setNotice({ type: "success", text: json.message });
      await fetchClasses();
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Failed to create demo course" });
    } finally {
      setCreating(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/courses/teacher", {
        headers: { Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
      });
      const json = await res.json();
      if (json.success && json.data) {
        setClasses(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch teacher classes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyllabusUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsingPdf(true);
    setPdfNotice("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/courses/parse-syllabus", {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Could not parse syllabus file");
      }
      const d = json.data;
      setForm((prev) => ({
        ...prev,
        code: d.code || prev.code,
        title: d.title || prev.title,
        academicYear: d.academicYear || prev.academicYear,
        semester: d.semester || prev.semester,
        batch: d.batch || prev.batch,
        prerequisites: d.prerequisites || prev.prerequisites,
        description: d.description || prev.description,
        courseOutcomesText:
          Array.isArray(d.courseOutcomes) && d.courseOutcomes.length > 0
            ? d.courseOutcomes.join("\n")
            : prev.courseOutcomesText,
        units:
          Array.isArray(d.units) && d.units.length > 0
            ? Array.from({ length: 5 }, (_, idx) => ({
                id: `u${idx + 1}`,
                title: d.units[idx]?.title || `Unit ${idx + 1}`,
                meta: d.units[idx]?.meta || `Lecture Hours: 8 | CO: ${idx + 1}`,
                content: d.units[idx]?.content || "",
              }))
            : prev.units,
      }));
      setPdfNotice(`Extracted details & 5 units from "${file.name}".`);
    } catch (err) {
      setPdfNotice(err.message || "Failed to extract syllabus PDF.");
    } finally {
      setParsingPdf(false);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!form.code || !form.title) {
      setNotice({ type: "error", text: "Course code and title are required!" });
      return;
    }

    setCreating(true);
    try {
      const courseOutcomes = form.courseOutcomesText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const units = (form.units || []).filter(
        (u) => u.title?.trim() || u.content?.trim()
      );

      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
        body: JSON.stringify({
          ...form,
          room: form.cabin,
          courseOutcomes,
          units,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice({ type: "success", text: json.message });
        setShowAddCourseModal(false);
        setPdfNotice("");
        setActiveUnitTab(0);
        setForm({
          code: "",
          title: "",
          description: "",
          instructorName: "",
          cabin: "326, ECE Block",
          schedule: "Mon/Wed 10:00 AM",
          capacity: "60",
          enrollmentKey: "",
          academicYear: "2026_27",
          semester: "7",
          batch: "ECE",
          prerequisites: "",
          courseOutcomesText: "",
          units: createEmptyUnits(),
        });
        await fetchClasses();
      } else {
        setNotice({ type: "error", text: json.message || "Failed to create course" });
      }
    } catch (err) {
      setNotice({ type: "error", text: "Error connecting to backend server." });
    } finally {
      setCreating(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  useEffect(() => {
    if (!selectedClassRoster?._id) {
      setAttendanceHistory({});
      return;
    }
    fetch(`/api/attendance/course/${selectedClassRoster._id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
    })
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => setAttendanceHistory(data || {}))
      .catch(() => setAttendanceHistory({}));
  }, [selectedClassRoster]);

  const saveAttendance = async () => {
    if (!selectedClassRoster || !attendanceDate) return;
    const records = selectedClassRoster.enrolledRoster.map((student) => ({
      studentId: student._id,
      status: attendanceStatuses[student._id],
    }));
    if (records.some((record) => !record.status)) {
      setNotice({ type: "error", text: "Choose present or absent for every enrolled student." });
      return;
    }
    setSavingAttendance(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
        body: JSON.stringify({ courseId: selectedClassRoster._id, date: attendanceDate, records }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Could not save attendance");
      setNotice({ type: "success", text: `Saved attendance for ${json.saved} students.` });
      const histRes = await fetch(`/api/attendance/course/${selectedClassRoster._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
      });
      if (histRes.ok) setAttendanceHistory(await histRes.json());
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not save attendance" });
    } finally {
      setSavingAttendance(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  return (
    <TeacherLayout title="My Classes">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <PageHeader
            title="Class Schedule & Course Management"
            description="Manage your assigned subjects, add new course offerings, and view live student enrollment rosters."
          />
          <div className="flex items-center gap-2">
            <button
              onClick={fetchClasses}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-card hover:bg-surface text-ink text-xs font-semibold shadow-xs transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync Rosters</span>
            </button>
            <button
              onClick={() => setShowAddCourseModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary hover:bg-primary/95 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>＋ Create Course</span>
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`p-3.5 rounded-md border text-xs font-medium flex items-center justify-between animate-in fade-in duration-200 ${
              notice.type === "success"
                ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
                : "bg-rose-500/10 text-rose-700 border-rose-500/20"
            }`}
          >
            <span>{notice.text}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-xs text-muted">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span>Fetching live course schedules from database...</span>
          </div>
        ) : classes.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-xs text-muted">
              No active teaching classes assigned. Click &quot;Create Course&quot; to add one or load a demo course!
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={handleCreateDemoCourse}
                disabled={creating}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15"
              >
                {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
                <span>Create Demo Course (22ECG73)</span>
              </button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => (
              <div
                key={c._id}
                className="rounded-lg border border-line bg-card p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded bg-primary/10 text-primary font-mono font-bold text-xs">
                      {c.code}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      <Users className="w-3.5 h-3.5" />
                      {c.studentsCount} / {c.capacity} Enrolled
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-ink leading-snug">{c.title}</h3>
                  </div>

                  <div className="space-y-1.5 text-xs text-muted pt-2 border-t border-line font-medium">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary shrink-0" />
                      <span>Cabin: <strong className="text-ink font-semibold">{c.cabin || c.room}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-primary shrink-0" />
                      <span>Schedule: <strong className="text-ink font-semibold">{c.schedule}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-primary shrink-0" />
                      <span>Enrollment Key: <strong className="font-mono text-primary">{c.enrollmentKey || `${c.code}2026`}</strong></span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedClassRoster(c)}
                  className="w-full py-2 px-3 rounded-md bg-surface hover:bg-line border border-line text-ink text-xs font-semibold flex items-center justify-center gap-2 transition-colors mt-2"
                >
                  <Users className="w-4 h-4 text-primary" />
                  <span>View Student Roster ({c.studentsCount})</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Create Course Modal */}
        {showAddCourseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-lg rounded-lg border border-line bg-card shadow-2xl overflow-hidden flex flex-col">
              <div className="bg-surface border-b border-line p-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                  <PlusCircle className="w-4 h-4 text-primary" />
                  Create New Course Offering
                </h3>
                <button
                  onClick={() => setShowAddCourseModal(false)}
                  className="p-1 rounded text-muted hover:text-ink transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCourse} className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
                {/* PDF / Syllabus Upload Auto-Fill */}
                <div className="rounded-md border border-dashed border-primary/40 bg-primary/5 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-ink">
                      <FileText className="w-4 h-4 text-primary" />
                      Upload Syllabus PDF / TXT (Auto-Fill Form &amp; 5 Units)
                    </span>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary/90">
                      {parsingPdf ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{parsingPdf ? "Extracting..." : "Upload PDF"}</span>
                      <input
                        type="file"
                        accept=".pdf,.txt,.md,.json"
                        className="hidden"
                        onChange={handleSyllabusUpload}
                      />
                    </label>
                  </div>
                  {pdfNotice && (
                    <p className="text-[11px] font-medium text-primary">{pdfNotice}</p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Course Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 22ECG73"
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink font-mono font-bold uppercase focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Enrollment Key</label>
                    <input
                      type="text"
                      placeholder="e.g. ITC2026"
                      value={form.enrollmentKey}
                      onChange={(e) => setForm({ ...form, enrollmentKey: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink font-mono focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Max Capacity</label>
                    <input
                      type="number"
                      required
                      value={form.capacity}
                      onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Course Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Information Theory and Coding"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full p-2 rounded border border-line bg-surface text-ink font-semibold focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Academic Year</label>
                    <input
                      type="text"
                      value={form.academicYear}
                      onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Semester</label>
                    <input
                      type="text"
                      value={form.semester}
                      onChange={(e) => setForm({ ...form, semester: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Batch</label>
                    <input
                      type="text"
                      value={form.batch}
                      onChange={(e) => setForm({ ...form, batch: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Description</label>
                  <textarea
                    rows={2}
                    placeholder="Course objectives and syllabus overview..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-2 rounded border border-line bg-surface text-ink focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Teacher Cabin</label>
                    <input
                      type="text"
                      value={form.cabin}
                      onChange={(e) => setForm({ ...form, cabin: e.target.value })}
                      placeholder="e.g. 326, ECE Block"
                      className="w-full p-2 rounded border border-line bg-surface text-ink focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Weekly Schedule</label>
                    <input
                      type="text"
                      value={form.schedule}
                      onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                      className="w-full p-2 rounded border border-line bg-surface text-ink focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Prerequisites</label>
                  <input
                    type="text"
                    placeholder="e.g. Signals & Systems, Probability"
                    value={form.prerequisites}
                    onChange={(e) => setForm({ ...form, prerequisites: e.target.value })}
                    className="w-full p-2 rounded border border-line bg-surface text-ink"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Course Outcomes (one per line)</label>
                  <textarea
                    rows={2}
                    placeholder={"CO1: Understand source coding\nCO2: Analyze channel capacity"}
                    value={form.courseOutcomesText}
                    onChange={(e) => setForm({ ...form, courseOutcomesText: e.target.value })}
                    className="w-full p-2 rounded border border-line bg-surface text-ink"
                  />
                </div>

                <div className="space-y-3 rounded border border-line bg-surface p-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold text-muted uppercase">
                      Course Units (Unit 1 – Unit 5)
                    </label>
                    <div className="flex gap-1">
                      {form.units.map((u, idx) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setActiveUnitTab(idx)}
                          className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                            activeUnitTab === idx
                              ? "bg-primary text-white"
                              : "border border-line bg-card text-muted hover:text-ink"
                          }`}
                        >
                          Unit {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  {form.units[activeUnitTab] && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder={`Unit ${activeUnitTab + 1} Title`}
                        value={form.units[activeUnitTab].title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev) => ({
                            ...prev,
                            units: prev.units.map((u, idx) =>
                              idx === activeUnitTab ? { ...u, title: val } : u
                            ),
                          }));
                        }}
                        className="w-full p-2 rounded border border-line bg-card text-ink font-medium"
                      />
                      <textarea
                        rows={3}
                        placeholder={`Unit ${activeUnitTab + 1} syllabus topics...`}
                        value={form.units[activeUnitTab].content}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev) => ({
                            ...prev,
                            units: prev.units.map((u, idx) =>
                              idx === activeUnitTab ? { ...u, content: val } : u
                            ),
                          }));
                        }}
                        className="w-full p-2 rounded border border-line bg-card text-ink"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCourseModal(false)}
                    className="px-3 py-1.5 rounded border border-line bg-surface text-ink hover:bg-line text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-1.5 rounded bg-primary text-white hover:bg-primary/95 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                  >
                    {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    <span>Publish Course</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Student Roster Modal */}
        {selectedClassRoster && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-2xl rounded-lg border border-line bg-card shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
              <div className="bg-surface border-b border-line p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-primary" />
                    Enrolled Roster: {selectedClassRoster.code} - {selectedClassRoster.title}
                  </h3>
                  <p className="text-xs text-muted">
                    Total Enrolled: {selectedClassRoster.studentsCount} students
                  </p>
                </div>
                <button
                  onClick={() => setSelectedClassRoster(null)}
                  className="p-1 rounded text-muted hover:text-ink hover:bg-line transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-end gap-3 border-b border-line p-4">
                <label className="text-xs font-medium text-muted">
                  Attendance date
                  <input type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} className="mt-1 block rounded border border-line bg-card px-2 py-1.5 text-ink" />
                </label>
                <button onClick={saveAttendance} disabled={savingAttendance || selectedClassRoster.enrolledRoster.length === 0} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                  {savingAttendance ? "Saving…" : "Save attendance"}
                </button>
              </div>

              <div className="p-4 overflow-y-auto">
                {selectedClassRoster.enrolledRoster.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted">
                    No students currently enrolled in this subject.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface border-b border-line text-muted uppercase font-semibold text-[10px]">
                        <tr>
                          <th className="py-2 px-3">Student Name</th>
                          <th className="py-2 px-3">ID</th>
                          <th className="py-2 px-3">Department</th>
                          <th className="py-2 px-3">History</th>
                          <th className="py-2 px-3">Mark Today</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line text-ink">
                        {selectedClassRoster.enrolledRoster.map((s) => {
                          const hist = attendanceHistory[s._id];
                          return (
                          <tr key={s._id} className="hover:bg-surface/50">
                            <td className="py-2.5 px-3 font-semibold flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px]">
                                <User className="w-3 h-3" />
                              </div>
                              <span>{s.name}</span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-muted">{s.studentId}</td>
                            <td className="py-2.5 px-3">{s.department || "CS"} (Yr {s.year || 1})</td>
                            <td className="py-2.5 px-3">
                              {hist && hist.total > 0 ? (
                                <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono font-semibold ${hist.atRisk ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"}`}>
                                  {hist.rate}% ({hist.present}/{hist.total}){hist.atRisk ? " • Low" : ""}
                                </span>
                              ) : (
                                <span className="text-muted">No data</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">
                              <select value={attendanceStatuses[s._id] || ""} onChange={(event) => setAttendanceStatuses((current) => ({ ...current, [s._id]: event.target.value }))} className="rounded border border-line bg-card px-2 py-1">
                                <option value="">Choose status</option>
                                <option value="present">Present</option>
                                <option value="absent">Absent</option>
                              </select>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
