import { useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Upload,
  Download,
  Calendar,
  FileText,
  Paperclip,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { DataTable } from "../../../shared/components/DataTable";
import { Badge } from "../../../shared/components/Badge";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { assignmentService } from "../../../shared/services/campusService";

const MOCK_ASSIGNMENTS = [
  {
    _id: "mock-asg-1",
    title: "Assignment 1: 5G NR & Massive MIMO Analysis",
    description:
      "Compare OFDM and SC-FDMA resource scheduling and analyze Massive MIMO capacity gains.",
    course: "22EC72",
    openedDate: "2026-02-05T00:00:00.000Z",
    dueDate: "2026-12-18T23:59:00.000Z",
    attachmentName: "22EC72_Assignment_1.txt",
    attachmentSize: "14 KB",
    status: "In progress",
    submittedFile: null,
    grade: null,
    isMock: true,
  },
  {
    _id: "mock-asg-2",
    title: "Backpropagation & Multi-Layer Perceptron Lab",
    description:
      "Implement forward and backward passes for a 2-layer neural network and plot loss curves.",
    course: "22EC74",
    openedDate: "2026-11-20T00:00:00.000Z",
    dueDate: "2026-12-21T23:59:00.000Z",
    attachmentName: "22EC74_MLP_Lab_Sheet.txt",
    attachmentSize: "18 KB",
    status: "In progress",
    submittedFile: null,
    grade: null,
    isMock: true,
  },
  {
    _id: "mock-asg-3",
    title: "ARM Cortex-M Interrupts & Thumb-2 Coding",
    description:
      "Write an interrupt-driven GPIO handler and measure latency cycles.",
    course: "22EC71",
    openedDate: "2026-11-10T00:00:00.000Z",
    dueDate: "2026-12-01T23:59:00.000Z",
    attachmentName: "22EC71_ARM_Assignment.txt",
    attachmentSize: "12 KB",
    status: "Submitted",
    submittedFile: "arm_interrupt_solution.pdf",
    grade: "18 / 20",
    feedback: "Clean ISR implementation.",
    isMock: true,
  },
];

const SUBMISSION_STORAGE_KEY = "ic_student_mock_submissions";

function getStoredSubmissions() {
  try {
    const raw = localStorage.getItem(SUBMISSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function triggerAssignmentDownload(assignment) {
  if (assignment.attachmentUrl) {
    window.open(assignment.attachmentUrl, "_blank", "noopener,noreferrer");
    return;
  }
  const content = [
    `Course: ${assignment.course || "Campus Course"}`,
    `Assignment: ${assignment.title}`,
    `Due Date: ${new Date(assignment.dueDate).toLocaleString()}`,
    "",
    "Instructions:",
    assignment.description || "Complete and upload your submission before the due date.",
  ].join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    assignment.attachmentName ||
    `${String(assignment.title || "assignment").replace(/[^a-z0-9]/gi, "_")}.txt`;
  a.click();
  window.URL.revokeObjectURL(url);
}

function getTimeRemainingText(dueDate, isSubmitted) {
  const diffMs = new Date(dueDate).getTime() - Date.now();
  const absHours = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60));
  const days = Math.floor(absHours / 24);
  const hours = absHours % 24;
  if (isSubmitted) return "Submitted";
  if (diffMs < 0) {
    return `Assignment is overdue by: ${days} days ${hours} hours`;
  }
  return `${days} days ${hours} hours remaining`;
}

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState(null);

  const load = () => {
    setIsLoading(true);
    assignmentService
      .getAll()
      .then(({ data }) => {
        const apiList = Array.isArray(data) ? data : [];
        const stored = getStoredSubmissions();
        const mockList = MOCK_ASSIGNMENTS.map((a) =>
          stored[a._id]
            ? {
                ...a,
                status: "Submitted",
                submittedFile: stored[a._id].fileName,
              }
            : a
        );
        setAssignments([...apiList, ...mockList]);
      })
      .catch(() => {
        const stored = getStoredSubmissions();
        setAssignments(
          MOCK_ASSIGNMENTS.map((a) =>
            stored[a._id]
              ? {
                  ...a,
                  status: "Submitted",
                  submittedFile: stored[a._id].fileName,
                }
              : a
          )
        );
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleDownload = (assignment) => {
    triggerAssignmentDownload(assignment);
    setNotice({
      type: "success",
      text: `Downloaded "${assignment.title}".`,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || !activeAssignment) return;

    setIsSubmitting(true);
    try {
      const fileSizeMB = (selectedFile.size / (1024 * 1024)).toFixed(2) + " MB";
      if (activeAssignment.isMock) {
        const stored = getStoredSubmissions();
        stored[activeAssignment._id] = {
          fileName: selectedFile.name,
          fileSize: fileSizeMB,
          submittedAt: new Date().toISOString(),
        };
        localStorage.setItem(SUBMISSION_STORAGE_KEY, JSON.stringify(stored));
      } else {
        await assignmentService.submit(activeAssignment._id, {
          fileName: selectedFile.name,
          fileSize: fileSizeMB,
        });
      }
      setNotice({
        type: "success",
        text: `Uploaded "${selectedFile.name}" for ${activeAssignment.title}.`,
      });
      setActiveAssignment(null);
      setSelectedFile(null);
      load();
    } catch (err) {
      console.error("Assignment submission failed:", err);
      setNotice({
        type: "error",
        text:
          err.response?.data?.message ||
          err.message ||
          "Failed to submit assignment.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const counts = useMemo(() => {
    const pending = assignments.filter((a) => a.status !== "Submitted").length;
    const submitted = assignments.filter((a) => a.status === "Submitted").length;
    const graded = assignments.filter((a) => Boolean(a.grade)).length;
    return { all: assignments.length, pending, submitted, graded };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    if (filter === "pending") return assignments.filter((a) => a.status !== "Submitted");
    if (filter === "submitted") return assignments.filter((a) => a.status === "Submitted");
    if (filter === "graded") return assignments.filter((a) => Boolean(a.grade));
    return assignments;
  }, [assignments, filter]);

  const columns = [
    {
      key: "title",
      header: "Assignment",
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ClipboardList className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-ink">{r.title}</p>
            {r.description && (
              <p className="line-clamp-1 max-w-sm text-xs text-muted">
                {r.description}
              </p>
            )}
            {r.attachmentName && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600">
                <Paperclip className="h-3 w-3" /> {r.attachmentName}
                {r.attachmentSize && (
                  <span className="text-indigo-400">· {r.attachmentSize}</span>
                )}
              </span>
            )}
          </div>
        </div>
      ),
    },
    { key: "course", header: "Course" },
    {
      key: "dueDate",
      header: "Due Date",
      render: (r) => {
        const isOverdue =
          r.status !== "Submitted" && new Date(r.dueDate) < new Date();
        return (
          <div className="flex items-center gap-1.5 text-sm">
            {isOverdue ? (
              <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
            ) : (
              <Calendar className="h-3.5 w-3.5 text-muted" />
            )}
            <span className={isOverdue ? "font-semibold text-rose-600" : "text-ink"}>
              {format(new Date(r.dueDate), "MMM d, yyyy")}
            </span>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const isSubmitted = r.status === "Submitted";
        const isOverdue = !isSubmitted && new Date(r.dueDate) < new Date();
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge
              variant={
                isSubmitted ? "success" : isOverdue ? "danger" : "warning"
              }
            >
              {isSubmitted ? "Submitted" : isOverdue ? "Overdue" : r.status}
            </Badge>
            {isSubmitted && r.submittedFile && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <FileText className="h-3.5 w-3.5" />
                {r.submittedFile}
              </span>
            )}
            {r.grade && (
              <span className="text-xs font-semibold text-emerald-700">
                Grade: {r.grade}
                {r.feedback ? ` — ${r.feedback}` : ""}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "action",
      header: "Actions",
      render: (r) => {
        const isSubmitted = r.status === "Submitted";
        return (
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 border border-line"
              onClick={() => handleDownload(r)}
            >
              <Download className="h-3.5 w-3.5" /> Download
            </Button>
            <Button
              variant={isSubmitted ? "ghost" : "primary"}
              size="sm"
              className="gap-1.5"
              onClick={() => setActiveAssignment(r)}
            >
              <Upload className="h-3.5 w-3.5" />
              {isSubmitted ? "Re-upload" : "Upload"}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <StudentLayout title="Assignments">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title="Campus Assignments"
          description="Download assignment briefs, check submission status, and upload your work."
        />

        {notice && (
          <div
            className={`flex items-center justify-between rounded-md border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: `All (${counts.all})` },
            { id: "pending", label: `Pending (${counts.pending})` },
            { id: "submitted", label: `Submitted (${counts.submitted})` },
            { id: "graded", label: `Graded (${counts.graded})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? "bg-primary text-white"
                  : "border border-line bg-card text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-card">
          <DataTable
            data={filteredAssignments}
            columns={columns}
            isLoading={isLoading}
            emptyMessage="No assignments match this filter."
          />
        </div>

        <Modal
          isOpen={activeAssignment !== null}
          onClose={() => {
            setActiveAssignment(null);
            setSelectedFile(null);
          }}
          title={activeAssignment?.title || "Assignment Submission"}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Submission Status Table (matching Moodle view) */}
            <div className="overflow-hidden rounded-md border border-line text-xs">
              <table className="w-full border-collapse">
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="w-40 bg-surface px-3 py-2 font-semibold text-ink">
                      Submission status
                    </td>
                    <td className="px-3 py-2 text-muted">
                      {activeAssignment?.status === "Submitted"
                        ? `Submitted (${activeAssignment.submittedFile})`
                        : "No submissions have been made yet"}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-surface px-3 py-2 font-semibold text-ink">
                      Grading status
                    </td>
                    <td className="px-3 py-2 text-muted">
                      {activeAssignment?.grade || "Not graded"}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-surface px-3 py-2 font-semibold text-ink">
                      Time remaining
                    </td>
                    <td
                      className={`px-3 py-2 font-medium ${
                        activeAssignment &&
                        activeAssignment.status !== "Submitted" &&
                        new Date(activeAssignment.dueDate) < new Date()
                          ? "text-rose-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {activeAssignment &&
                        getTimeRemainingText(
                          activeAssignment.dueDate,
                          activeAssignment.status === "Submitted"
                        )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2.5 text-xs">
              <span className="text-muted">Assignment brief / question sheet</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 border border-line bg-card"
                onClick={() => activeAssignment && handleDownload(activeAssignment)}
              >
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-ink">
                Upload Submission File
              </label>
              <div className="flex w-full items-center justify-center">
                <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line bg-card transition-colors hover:bg-surface">
                  <div className="flex flex-col items-center justify-center pb-4 pt-4">
                    <Upload className="mb-2 h-7 w-7 text-muted" />
                    <p className="mb-1 text-sm font-medium text-ink">
                      {selectedFile
                        ? selectedFile.name
                        : "Click to select assignment file"}
                    </p>
                    <p className="text-xs text-muted">
                      {selectedFile
                        ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                        : "PDF, ZIP, DOCX up to 10MB"}
                    </p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleFileChange}
                    required={!activeAssignment?.submittedFile}
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-line pt-4">
              <Button
                variant="ghost"
                type="button"
                onClick={() => {
                  setActiveAssignment(null);
                  setSelectedFile(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={isSubmitting || !selectedFile}
              >
                {isSubmitting ? "Uploading..." : "Add submission"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </StudentLayout>
  );
}
