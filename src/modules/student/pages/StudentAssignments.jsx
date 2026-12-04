import { useEffect, useState } from "react";
import { ClipboardList, Upload, Check, Calendar, FileText, Paperclip, Download } from "lucide-react";
import { format } from "date-fns";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { DataTable } from "../../../shared/components/DataTable";
import { Badge } from "../../../shared/components/Badge";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { assignmentService } from "../../../shared/services/campusService";

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = () => {
    setIsLoading(true);
    assignmentService
      .getAll()
      .then(({ data }) => setAssignments(data))
      .catch(() => {})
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || !activeAssignment) return;

    setIsSubmitting(true);
    try {
      const fileSizeMB = (selectedFile.size / (1024 * 1024)).toFixed(2) + " MB";
      const payload = {
        fileName: selectedFile.name,
        fileSize: fileSizeMB,
      };

      await assignmentService.submit(activeAssignment._id, payload);
      setActiveAssignment(null);
      setSelectedFile(null);
      load();
    } catch (err) {
      console.error("Assignment submission failed:", err);
      alert(err.response?.data?.message || err.message || "Failed to submit assignment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: "Assignment",
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ClipboardList className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-ink">{r.title}</p>
            {r.description && <p className="text-xs text-muted max-w-sm line-clamp-1">{r.description}</p>}
            {r.attachmentName && (
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 rounded-full px-2 py-0.5">
                <Paperclip className="h-3 w-3" /> {r.attachmentName}
                {r.attachmentSize && <span className="text-indigo-400">· {r.attachmentSize}</span>}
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
      render: (r) => (
        <span className="text-sm text-ink flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-muted" />
          {format(new Date(r.dueDate), "MMM d, yyyy")}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const isSubmitted = r.status === "Submitted";
        return (
          <div className="flex flex-col gap-1 items-start">
            <Badge variant={isSubmitted ? "success" : "warning"}>
              {r.status}
            </Badge>
            {isSubmitted && r.submittedFile && (
              <span className="text-xs text-muted flex items-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                {r.submittedFile}
              </span>
            )}
            {r.grade && (
              <span className="text-xs font-semibold text-emerald-700">
                Grade: {r.grade}{r.feedback ? ` — ${r.feedback}` : ""}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "action",
      header: "",
      render: (r) => {
        const isSubmitted = r.status === "Submitted";
        return (
          <div className="flex justify-end">
            <Button
              variant={isSubmitted ? "ghost" : "primary"}
              size="sm"
              className="gap-1.5"
              onClick={() => setActiveAssignment(r)}
            >
              {isSubmitted ? (
                <>Edit Submission</>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" /> Submit File
                </>
              )}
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
          description="View active milestones, course instructions, and manage document uploads."
        />

        <div className="bg-card border border-line rounded-lg overflow-hidden">
          <DataTable
            data={assignments}
            columns={columns}
            isLoading={isLoading}
            emptyMessage="No active assignments found."
          />
        </div>

        {/* Upload submission modal */}
        <Modal
          isOpen={activeAssignment !== null}
          onClose={() => {
            setActiveAssignment(null);
            setSelectedFile(null);
          }}
          title={`Submit Assignment: ${activeAssignment?.title}`}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-surface p-3.5 border border-line rounded-md text-sm space-y-1.5">
              <p className="text-xs text-muted">Academic details:</p>
              <div className="flex justify-between">
                <span className="font-semibold text-ink">Course:</span>
                <span className="text-muted">{activeAssignment?.course}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-ink">Deadline:</span>
                <span className="text-muted">
                  {activeAssignment && format(new Date(activeAssignment.dueDate), "MMMM d, yyyy")}
                </span>
              </div>
              {activeAssignment?.description && (
                <div className="pt-2 border-t border-line mt-2">
                  <span className="font-semibold text-ink block mb-0.5">Instructions:</span>
                  <p className="text-xs text-muted leading-relaxed">{activeAssignment.description}</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Upload File Section
              </label>
              
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-line border-dashed rounded-lg cursor-pointer bg-card hover:bg-surface transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="w-8 h-8 text-muted mb-2" />
                    <p className="mb-1 text-sm text-ink font-medium">
                      {selectedFile ? selectedFile.name : "Click to select assignment file"}
                    </p>
                    <p className="text-xs text-muted">
                      {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : "PDF, ZIP, DOCX up to 10MB"}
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

            <div className="flex justify-end gap-3 pt-4 border-t border-line">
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
                disabled={isSubmitting || (!selectedFile && !activeAssignment?.submittedFile)}
              >
                {isSubmitting ? "Uploading..." : "Submit Assignment"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </StudentLayout>
  );
}
