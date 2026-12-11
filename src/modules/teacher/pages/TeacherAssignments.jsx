import { useEffect, useState } from "react";
import {
  ClipboardList, Plus, X, Calendar, BookOpen,
  Users, CheckCircle2, Clock, AlertCircle,
  Paperclip, FileText, Upload
} from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { assignmentService } from "../../../shared/services/campusService";

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay },
});

const emptyForm = { title: "", description: "", course: "", unit: "u1", dueDate: "" };

export default function TeacherAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [attachedFile, setAttachedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reviewAssignment, setReviewAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradeInputs, setGradeInputs] = useState({});
  const [savingGradeId, setSavingGradeId] = useState(null);

  const load = () => {
    setIsLoading(true);
    assignmentService
      .getAll()
      .then(({ data }) => setAssignments(data))
      .catch(() => setAssignments([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title || !form.course || !form.dueDate) {
      setError("Title, course, and due date are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        attachmentName: attachedFile ? attachedFile.name : null,
        attachmentSize: attachedFile ? `${(attachedFile.size / 1024).toFixed(1)} KB` : null,
        // No real upload server – store the filename only
      };
      await assignmentService.create(payload);
      setSuccess("Assignment created successfully!");
      setShowForm(false);
      setForm(emptyForm);
      setAttachedFile(null);
      load();
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create assignment.");
    } finally {
      setSaving(false);
    }
  };

  const isOverdue = (date) => new Date(date) < new Date();
  const isDueSoon = (date) => {
    const diff = new Date(date) - new Date();
    return diff > 0 && diff < 2 * 24 * 60 * 60 * 1000;
  };

  const openSubmissions = async (assignment) => {
    setReviewAssignment(assignment);
    setLoadingSubmissions(true);
    try {
      const { data } = await assignmentService.getSubmissions(assignment._id);
      const list = Array.isArray(data) ? data : [];
      setSubmissions(list);
      const nextInputs = {};
      for (const s of list) {
        nextInputs[s._id] = { grade: s.grade || "", feedback: s.feedback || "" };
      }
      setGradeInputs(nextInputs);
    } catch {
      setSubmissions([]);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleSaveGrade = async (submissionId) => {
    if (!reviewAssignment) return;
    setSavingGradeId(submissionId);
    try {
      const { grade, feedback } = gradeInputs[submissionId] || {};
      const { data: updated } = await assignmentService.gradeSubmission(
        reviewAssignment._id,
        submissionId,
        { grade, feedback }
      );
      setSubmissions((prev) => prev.map((s) => (s._id === submissionId ? updated : s)));
      setSuccess("Grade saved!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save grade.");
    } finally {
      setSavingGradeId(null);
    }
  };

  const handleViewSubmissionFile = async (submission) => {
    if (!reviewAssignment) return;
    try {
      const res = await assignmentService.getSubmissionFile(
        reviewAssignment._id,
        submission._id
      );
      const blobUrl = window.URL.createObjectURL(res.data);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "No uploaded PDF file found for this submission."
      );
    }
  };

  return (
    <TeacherLayout title="Assignments">
      <div className="mx-auto max-w-5xl space-y-6 pb-10">

        {/* Header */}
        <motion.div {...fadeUp(0)} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <ClipboardList className="h-6 w-6 text-indigo-600" />
              Assignment Management
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Create assignments for your classes. Students will see them instantly.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => { setShowForm(true); setError(""); }}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-all"
          >
            <Plus className="h-4 w-4" /> New Assignment
          </motion.button>
        </motion.div>

        {/* Success toast */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> {success}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Create Assignment Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <Plus className="h-4 w-4 text-indigo-600" /> Create New Assignment
                </h2>
                <button onClick={() => { setShowForm(false); setError(""); }}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-white hover:text-gray-700 transition-colors">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Assignment Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="title"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="e.g. Lab Report #3"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Course Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="course"
                      value={form.course}
                      onChange={handleChange}
                      placeholder="e.g. CS301"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Due Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="dueDate"
                      type="date"
                      value={form.dueDate}
                      onChange={handleChange}
                      min={new Date().toISOString().split("T")[0]}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Target Unit (Course Section) <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="unit"
                      value={form.unit}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition"
                    >
                      <option value="u1">Unit 1</option>
                      <option value="u2">Unit 2</option>
                      <option value="u3">Unit 3</option>
                      <option value="u4">Unit 4</option>
                      <option value="u5">Unit 5</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Instructions / Description
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Add instructions, guidelines, or notes for students..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 shadow-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition resize-none"
                  />
                </div>

                {/* PDF / File Attachment */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                    <Paperclip className="h-4 w-4 text-indigo-500" /> Attach Reference File
                    <span className="text-xs font-normal text-gray-400 ml-1">(PDF, DOCX, ZIP — optional)</span>
                  </label>

                  {!attachedFile ? (
                    <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-indigo-200 rounded-xl cursor-pointer bg-indigo-50/40 hover:bg-indigo-50 transition-colors group">
                      <Upload className="h-7 w-7 text-indigo-300 group-hover:text-indigo-500 mb-2 transition-colors" />
                      <p className="text-sm font-medium text-indigo-500">Click to attach a file</p>
                      <p className="text-xs text-gray-400 mt-0.5">PDF, DOCX, ZIP up to 25 MB</p>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.zip,.pptx,.txt"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && setAttachedFile(e.target.files[0])}
                      />
                    </label>
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100">
                        <FileText className="h-5 w-5 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{attachedFile.name}</p>
                        <p className="text-xs text-gray-500">{(attachedFile.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAttachedFile(null)}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-indigo-100 hover:text-red-500 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                    <AlertCircle className="h-4 w-4 text-red-500 shrink-0" /> {error}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-indigo-100">
                  <button type="button" onClick={() => { setShowForm(false); setError(""); }}
                    className="rounded-xl border border-gray-200 bg-white px-5 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving}
                    className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:shadow-md transition-all disabled:opacity-60">
                    {saving ? (
                      <><span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
                    ) : (
                      <><CheckCircle2 className="h-4 w-4" /> Create Assignment</>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats row */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Total Assignments", value: assignments.length, icon: ClipboardList, color: "text-indigo-600", bg: "bg-indigo-50" },
            { label: "Due This Week", value: assignments.filter(a => isDueSoon(a.dueDate)).length, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Overdue", value: assignments.filter(a => isOverdue(a.dueDate)).length, icon: AlertCircle, color: "text-red-600", bg: "bg-red-50" },
          ].map((s, i) => (
            <motion.div key={s.label} {...fadeUp(i * 0.08)}
              className="flex items-center gap-4 rounded-xl bg-white border border-gray-100 px-5 py-4 shadow-sm">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Assignment Cards */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <span className="h-8 w-8 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
          </div>
        ) : assignments.length === 0 ? (
          <motion.div {...fadeUp(0.1)} className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 py-16 text-center">
            <ClipboardList className="h-12 w-12 text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No assignments yet</p>
            <p className="text-sm text-gray-400 mt-1">Click "New Assignment" to create your first one</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {assignments.map((a, i) => {
              const overdue = isOverdue(a.dueDate);
              const soon = isDueSoon(a.dueDate);
              return (
                <motion.div key={a._id} {...fadeUp(i * 0.06)}
                  whileHover={{ x: 4 }}
                  className="flex items-center gap-4 rounded-xl bg-white border border-gray-100 p-5 shadow-sm"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${overdue ? "bg-red-100" : soon ? "bg-amber-100" : "bg-indigo-100"}`}>
                    <ClipboardList className={`h-5 w-5 ${overdue ? "text-red-600" : soon ? "text-amber-600" : "text-indigo-600"}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{a.title}</p>
                    {a.description && (
                      <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{a.description}</p>
                    )}
                    <div className="mt-1.5 flex items-center gap-3 flex-wrap">
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <BookOpen className="h-3.5 w-3.5" /> {a.course}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <Calendar className="h-3.5 w-3.5" /> Due: {format(new Date(a.dueDate), "MMM d, yyyy")}
                      </span>
                      {a.submitted !== undefined && (
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <Users className="h-3.5 w-3.5" /> {a.submitted}/{a.total} submitted
                        </span>
                      )}
                      {a.attachmentName && (
                        <span className="flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 rounded-full px-2 py-0.5">
                          <FileText className="h-3 w-3" /> {a.attachmentName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openSubmissions(a)}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      View Submissions
                    </button>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      overdue ? "bg-red-50 text-red-600"
                      : soon ? "bg-amber-50 text-amber-600"
                      : "bg-emerald-50 text-emerald-600"
                    }`}>
                      {overdue ? "Overdue" : soon ? "Due Soon" : "Active"}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {reviewAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-2xl rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
              <div className="border-b border-gray-200 px-5 py-4 flex items-center justify-between bg-gray-50">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Submissions — {reviewAssignment.title}
                  </h3>
                  <p className="text-xs text-gray-500">{reviewAssignment.course}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewAssignment(null)}
                  className="p-1 rounded text-gray-400 hover:text-gray-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto space-y-3">
                {loadingSubmissions ? (
                  <p className="text-sm text-gray-500">Loading submissions...</p>
                ) : submissions.length === 0 ? (
                  <p className="text-sm text-gray-500">No students have submitted this assignment yet.</p>
                ) : (
                  submissions.map((sub) => (
                    <div key={sub._id} className="rounded-lg border border-gray-200 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {sub.studentId?.name || "Student"}{" "}
                            <span className="text-xs font-mono text-gray-500">
                              ({sub.studentId?.studentId || "—"})
                            </span>
                          </p>
                          <p className="text-xs text-gray-500">
                            File: {sub.fileName} {sub.fileSize ? `(${sub.fileSize})` : ""} · Submitted{" "}
                            {format(new Date(sub.submittedAt), "MMM d, yyyy HH:mm")}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewSubmissionFile(sub)}
                            className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <FileText className="h-3.5 w-3.5" /> View PDF
                          </button>
                          {sub.grade && (
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              Grade: {sub.grade}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Grade (e.g. A / 95)"
                          value={gradeInputs[sub._id]?.grade || ""}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [sub._id]: { ...prev[sub._id], grade: e.target.value },
                            }))
                          }
                          className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Feedback for student"
                          value={gradeInputs[sub._id]?.feedback || ""}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [sub._id]: { ...prev[sub._id], feedback: e.target.value },
                            }))
                          }
                          className="sm:col-span-2 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={savingGradeId === sub._id}
                          onClick={() => handleSaveGrade(sub._id)}
                          className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {savingGradeId === sub._id ? "Saving..." : "Save Grade"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
