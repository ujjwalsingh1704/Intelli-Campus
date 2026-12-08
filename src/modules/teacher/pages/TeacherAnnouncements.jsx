import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  MapPin,
  Loader2,
  Megaphone,
  Download,
  FileText,
} from "lucide-react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { Button } from "../../../shared/components/Button";
import { eventService } from "../../../shared/services/campusService";

const CATEGORIES = [
  "All",
  "Exams",
  "Lab Exam",
  "SEE Exam",
  "Academic",
  "Placement",
  "Cultural",
  "Club",
  "Emergency",
];

export default function TeacherAnnouncements() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    eventService
      .getAll()
      .then(({ data }) => {
        setEvents(Array.isArray(data) ? data : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredEvents = useMemo(() => {
    if (categoryFilter === "All") return events;
    return events.filter((ev) => ev.category === categoryFilter);
  }, [events, categoryFilter]);

  const handleDownload = async (ev) => {
    try {
      setDownloadingId(ev._id);
      const { data } = await eventService.downloadDocument(ev._id);
      const url = window.URL.createObjectURL(new Blob([data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = ev.documentName || "announcement-document";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      // ignore download errors
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <TeacherLayout>
      <PageHeader
        title="Announcements & Exam Schedules"
        description="Official notices, MSE/Lab/SEE timetables, and campus updates shared by Admin for faculty"
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              categoryFilter === cat
                ? "bg-primary text-white border-primary"
                : "bg-card text-muted border-line hover:text-ink"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted" />
        </div>
      ) : filteredEvents.length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <Megaphone className="mx-auto h-8 w-8 text-muted mb-2" />
            <p className="text-sm text-muted">
              No announcements found for this category.
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((ev) => (
            <Card key={ev._id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {ev.title}
                    </h3>
                    <Badge variant={priorityToBadge(ev.priority)}>
                      {ev.priority}
                    </Badge>
                    {ev.category && <Badge variant="info">{ev.category}</Badge>}
                    {ev.targetAudience === "teacher" && (
                      <Badge variant="warning">Faculty Only</Badge>
                    )}
                  </div>
                  {ev.description && (
                    <p className="text-sm text-muted">{ev.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted">
                    {ev.date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(ev.date).toLocaleDateString()}
                        {ev.time ? ` · ${ev.time}` : ""}
                      </span>
                    )}
                    {ev.venue && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {ev.venue}
                      </span>
                    )}
                    {ev.createdBy?.name && (
                      <span>
                        Posted by {ev.createdBy.name}
                        {ev.createdBy.role ? ` (${ev.createdBy.role})` : ""}
                      </span>
                    )}
                  </div>
                </div>

                {ev.documentPath && ev.documentName && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownload(ev)}
                    disabled={downloadingId === ev._id}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingId === ev._id ? "Downloading..." : ev.documentName}
                  </Button>
                )}
              </div>

              {ev.scheduleTable?.columns?.length > 0 &&
                ev.scheduleTable?.rows?.length > 0 && (
                  <div className="mt-4 overflow-x-auto rounded-md border border-line">
                    <div className="flex items-center gap-2 bg-surface px-3 py-2 border-b border-line text-xs font-semibold text-ink">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      <span>Uploaded Timetable / Schedule</span>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="bg-surface/60 text-muted border-b border-line">
                        <tr>
                          {ev.scheduleTable.columns.map((col, idx) => (
                            <th key={idx} className="px-3 py-2 font-medium">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {ev.scheduleTable.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-surface/40">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3 py-2 text-ink">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
            </Card>
          ))}
        </div>
      )}
    </TeacherLayout>
  );
}
