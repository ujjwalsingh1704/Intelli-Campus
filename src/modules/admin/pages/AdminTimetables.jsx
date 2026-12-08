import { useEffect, useState } from "react";
import {
  CalendarClock,
  Upload,
  FileText,
  Download,
  Trash2,
  GraduationCap,
  Users,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Button } from "../../../shared/components/Button";
import { Input } from "../../../shared/components/Input";
import { Badge } from "../../../shared/components/Badge";
import { timetableService } from "../../../shared/services/campusService";

function TimetableUploadCard({
  role,
  heading,
  subheading,
  icon: Icon,
  accentClass,
  defaultTitle,
  current,
  onUploaded,
  onDeleted,
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [subtitle, setSubtitle] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("targetRole", role);
      fd.append("title", title.trim() || defaultTitle);
      fd.append("subtitle", subtitle.trim());
      fd.append("document", file);
      const { data } = await timetableService.upload(fd);
      setFile(null);
      setSubtitle("");
      onUploaded(data);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to upload timetable file.");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async () => {
    if (!current?._id) return;
    setDownloading(true);
    try {
      const { data } = await timetableService.downloadDocument(current._id);
      const blobUrl = window.URL.createObjectURL(
        new Blob([data], { type: current.documentMimeType || "application/pdf" })
      );
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not open file.");
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!current?._id) return;
    try {
      await timetableService.remove(current._id);
      onDeleted(current._id);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete timetable.");
    }
  };

  return (
    <Card className="flex flex-col justify-between space-y-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accentClass}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink">{heading}</h3>
              <p className="text-xs text-muted">{subheading}</p>
            </div>
          </div>
          <Badge variant={current ? "success" : "default"}>
            {current ? "Active" : "Not Uploaded"}
          </Badge>
        </div>

        {current && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  {current.title}
                </p>
                {current.subtitle && (
                  <p className="text-xs text-emerald-800 pl-5">{current.subtitle}</p>
                )}
                <p className="text-xs text-emerald-700 pl-5">
                  <FileText className="inline h-3.5 w-3.5 mr-1" />
                  {current.documentName} · {current.documentSize}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleDownload}
                  disabled={downloading}
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloading ? "Opening..." : "View File"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleDelete}
                  className="text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {current.grid?.columns?.length > 0 && current.grid?.rows?.length > 0 && (
              <div className="mt-2 max-h-40 overflow-auto rounded border border-emerald-200 bg-white">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead className="bg-slate-900 text-white">
                    <tr>
                      {current.grid.columns.map((c, idx) => (
                        <th key={idx} className="border border-slate-700 px-2 py-1.5">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {current.grid.rows.map((r, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        {r.map((cell, cIdx) => (
                          <td key={cIdx} className="border border-slate-200 px-2 py-1 text-slate-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-3 border-t border-line pt-4">
          {error && (
            <p className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700 border border-rose-200">
              {error}
            </p>
          )}

          <Input
            label="Timetable Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={defaultTitle}
          />

          <Input
            label="Semester / Department Note (optional)"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder={
              role === "student"
                ? "e.g. VII Semester ECE · 9:00 AM – 4:15 PM"
                : "e.g. All Faculty · Odd Semester 2026"
            }
          />

          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Upload Timetable (PDF, Excel, or JPG/JPEG)
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface px-4 py-4 text-xs font-semibold text-ink hover:border-primary hover:bg-primary/5 transition-colors">
              <Upload className="h-4 w-4 text-primary" />
              <span className="truncate">
                {file ? file.name : "Choose PDF, Excel (.xlsx/.csv), or JPG/JPEG"}
              </span>
              <input
                type="file"
                accept=".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <Button type="submit" disabled={uploading} className="w-full">
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading Timetable...
              </>
            ) : (
              <>
                <CalendarClock className="h-4 w-4" />
                {current ? "Replace Timetable" : "Upload & Publish Timetable"}
              </>
            )}
          </Button>
        </form>
      </div>
    </Card>
  );
}

export default function AdminTimetables() {
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    timetableService
      .getAll()
      .then(({ data }) => setTimetables(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const studentTimetable = timetables.find((t) => t.targetRole === "student") || null;
  const teacherTimetable = timetables.find((t) => t.targetRole === "teacher") || null;

  const handleUploaded = (item) => {
    setTimetables((prev) => [item, ...prev.filter((t) => t.targetRole !== item.targetRole)]);
    setNotice(
      item.targetRole === "student"
        ? "Student Timetable PDF published — visible exclusively on the Student Dashboard grid."
        : "Class Teacher Timetable PDF published — visible exclusively in the Teacher portal."
    );
  };

  const handleDeleted = (id) => {
    setTimetables((prev) => prev.filter((t) => t._id !== id));
    setNotice("Timetable removed.");
  };

  return (
    <div>
      <PageHeader
        title="Class Timetables (PDF)"
        description="Upload separate PDF timetables for Students and Class Teachers. Each timetable is strictly visible only to its intended role."
      />

      {notice && (
        <div className="mb-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <TimetableUploadCard
            role="student"
            heading="Student Class Timetable"
            subheading="Shown ONLY to Students inside their Dashboard timetable grid"
            icon={GraduationCap}
            accentClass="bg-blue-50 text-blue-600"
            defaultTitle="Student Weekly Class Timetable"
            current={studentTimetable}
            onUploaded={handleUploaded}
            onDeleted={handleDeleted}
          />

          <TimetableUploadCard
            role="teacher"
            heading="Class Teacher Timetable"
            subheading="Shown ONLY to Teachers in their Teacher Dashboard timetable"
            icon={Users}
            accentClass="bg-indigo-50 text-indigo-600"
            defaultTitle="Class Teacher Weekly Timetable"
            current={teacherTimetable}
            onUploaded={handleUploaded}
            onDeleted={handleDeleted}
          />
        </div>
      )}
    </div>
  );
}
