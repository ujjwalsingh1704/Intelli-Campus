import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  MapPin,
  Loader2,
  Megaphone,
  Download,
  FileText,
  UserCheck,
} from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge, priorityToBadge } from "../../../shared/components/Badge";
import { Button } from "../../../shared/components/Button";
import { eventService } from "../../../shared/services/campusService";
import { useAuth } from "../../../context/AuthContext";

const MOCK_ANNOUNCEMENTS = [
  {
    _id: "ann-exam-1",
    title: "MSE-2 Theory Exam Schedule — VII Sem ECE",
    description:
      "Mid-Semester Examination timetable for VII Semester ECE. Students must report 15 minutes before exam commencement with ID cards.",
    date: "2026-11-19T00:00:00.000Z",
    time: "9:30 AM – 3:00 PM",
    venue: "ECE Block · Rooms 324, 325, 326",
    priority: "High",
    category: "Exams",
    uploadedBy: "Admin · Controller of Examination & HOD ECE",
    documentName: "VII_ECE_MSE2_Exam_Timetable.txt",
    documentSize: "24 KB",
    scheduleTable: {
      columns: ["Date / Day", "9:30 AM - 11:00 AM", "1:30 PM - 3:00 PM"],
      rows: [
        [
          "19-11-2026 (Thursday)",
          "ARM Programming and Optimization (22EC71)",
          "—",
        ],
        [
          "20-11-2026 (Friday)",
          "—",
          "LTE and Beyond 5G (22EC72)",
        ],
        [
          "23-11-2026 (Monday)",
          "Information Theory and Coding (22ECG73)",
          "Applications of Analog & Digital VLSI Circuits (22ECE762) / Optical Fiber Communication (22ECE763) / Operation Research (22ECE764) / Cryptography & Network Security (22ECE765)",
        ],
        [
          "24-11-2026 (Tuesday)",
          "—",
          "Artificial Neural Networks (22EC74)",
        ],
      ],
    },
    isMock: true,
  },
  {
    _id: "ann-lab-1",
    title: "22ECL75 Power Electronics Lab Exam (Batches C1, C2, C3)",
    description:
      "Final practical examination schedule for Power Electronics Lab. Bring signed observation book and certified lab record.",
    date: "2026-12-21T00:00:00.000Z",
    time: "10:05 AM – 3:20 PM",
    venue: "Power Electronics Lab · Room 234",
    priority: "High",
    category: "Lab Exam",
    uploadedBy: "Teacher · Ms. Ayesha S & Dr. Manohara H T",
    documentName: "22ECL75_Lab_Exam_Schedule.txt",
    documentSize: "16 KB",
    scheduleTable: {
      columns: ["Batch", "Date & Time", "Faculty Examiners"],
      rows: [
        [
          "Batch C1",
          "21-12-2026 · 10:05 AM - 12:35 PM",
          "Ms. Ayesha S + Dr. Manohara H T",
        ],
        [
          "Batch C2",
          "22-12-2026 · 10:05 AM - 12:35 PM",
          "Dr. Rajani N + Dr. Kushalatha",
        ],
        [
          "Batch C3",
          "23-12-2026 · 1:30 PM - 4:00 PM",
          "Dr. Raghunatha R + Mr. Subhra C",
        ],
      ],
    },
    isMock: true,
  },
  {
    _id: "ann-see-1",
    title: "SEE Odd Semester 2026-27 Exam & Hall Ticket Circular",
    description:
      "Semester End Examination (SEE) commences 04 Jan 2027. Students with ≥ 85% attendance can download hall tickets from the exam portal.",
    date: "2027-01-04T00:00:00.000Z",
    time: "09:00 AM",
    venue: "Main Examination Block",
    priority: "High",
    category: "SEE Exam",
    uploadedBy: "Admin · Dr. Prashanth V (Controller of Examination)",
    documentName: "SEE_Odd_2026_27_Circular.txt",
    documentSize: "18 KB",
    isMock: true,
  },
  {
    _id: "ann-class-1",
    title: "22EC72 LTE & Beyond 5G — Revision & Doubt-Clearing Class",
    description:
      "Special revision class covering Massive MIMO, 5G NR Security, and SON Evolution before MSE & SEE.",
    date: "2026-12-14T00:00:00.000Z",
    time: "01:30 PM",
    venue: "Room 326, ECE Block",
    priority: "Medium",
    category: "Class",
    uploadedBy: "Teacher · Dr. Parameshachari B D",
    documentName: "22EC72_Revision_Topics.txt",
    documentSize: "11 KB",
    isMock: true,
  },
  {
    _id: "ann-class-2",
    title: "22ECP77 Project Phase-I Final Review",
    description:
      "All VII Sem ECE batches must submit Phase-I synopsis and present hardware/simulation progress.",
    date: "2026-12-23T00:00:00.000Z",
    time: "02:25 PM",
    venue: "Project Lab · Room 225",
    priority: "Medium",
    category: "Class",
    uploadedBy: "Teacher · Dr. Vinaykumar R & Dr. Bharathi C",
    documentName: "22ECP77_Phase1_Review_Rubrics.txt",
    documentSize: "14 KB",
    isMock: true,
  },
];

async function downloadAnnouncementDoc(item) {
  if (!item.isMock && item.documentName) {
    const res = await eventService.downloadDocument(item._id);
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement("a");
    a.href = url;
    a.download = item.documentName;
    a.click();
    window.URL.revokeObjectURL(url);
    return;
  }

  if (item.attachmentUrl || item.documentUrl) {
    window.open(
      item.attachmentUrl || item.documentUrl,
      "_blank",
      "noopener,noreferrer"
    );
    return;
  }

  const lines = [
    `TITLE: ${item.title}`,
    `CATEGORY: ${item.category || "Announcement"}`,
    `UPLOADED BY: ${item.uploadedBy || "Admin / Faculty"}`,
    `DATE: ${new Date(item.date).toLocaleDateString()} (${item.time || ""})`,
    `VENUE: ${item.venue || "ECE Department"}`,
    "",
    "DETAILS:",
    item.description || "",
  ];

  if (item.scheduleTable) {
    lines.push("", "SCHEDULE:");
    lines.push(item.scheduleTable.columns.join(" | "));
    lines.push("-".repeat(60));
    for (const row of item.scheduleTable.rows) {
      lines.push(row.join(" | "));
    }
  }

  const blob = new Blob([lines.join("\n")], {
    type: "text/plain;charset=utf-8",
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download =
    item.documentName ||
    item.attachmentName ||
    `${String(item.title || "announcement").replace(/[^a-z0-9]/gi, "_")}.txt`;
  a.click();
  window.URL.revokeObjectURL(url);
}

export default function StudentEvents() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState(null);

  const load = () => {
    setIsLoading(true);
    eventService
      .getAll()
      .then(({ data }) => {
        const apiItems = Array.isArray(data) ? data : [];
        setAnnouncements([...apiItems, ...MOCK_ANNOUNCEMENTS]);
      })
      .catch(() => {
        setAnnouncements(MOCK_ANNOUNCEMENTS);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const categories = ["all", "Academic", "Exams", "Lab Exam", "SEE Exam", "Class", "Club"];

  const filteredAnnouncements = useMemo(() => {
    if (filter === "all") return announcements;
    return announcements.filter(
      (a) => String(a.category || "").toLowerCase() === filter.toLowerCase()
    );
  }, [announcements, filter]);

  const handleDownload = async (item) => {
    try {
      await downloadAnnouncementDoc(item);
      setNotice({
        type: "success",
        text: `Downloaded "${item.documentName || item.attachmentName || item.title}".`,
      });
    } catch {
      setNotice({
        type: "error",
        text: "Failed to download document.",
      });
    }
  };

  return (
    <StudentLayout title="Announcements">
      <div className="mx-auto max-w-5xl space-y-6 pb-8">
        <PageHeader
          title="Exam & Class Announcements"
          description="Live exam timetables, lab schedules, SEE circulars, and downloadable documents uploaded by Admin and Faculty."
        />

        {notice && (
          <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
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
          {categories.map((cat) => {
            const count =
              cat === "all"
                ? announcements.length
                : announcements.filter(
                    (a) =>
                      String(a.category || "").toLowerCase() ===
                      cat.toLowerCase()
                  ).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === cat
                    ? "bg-primary text-white"
                    : "border border-line bg-card text-muted hover:text-ink"
                }`}
              >
                {cat === "all" ? `All (${count})` : `${cat} (${count})`}
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Loading announcements...
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <Card padding="lg" className="text-center text-sm text-muted">
            No announcements in this category.
          </Card>
        ) : (
          <ul className="space-y-4">
            {filteredAnnouncements.map((item) => {
              const docName =
                item.documentName ||
                item.attachmentName ||
                "Circular_Document.txt";
              const uploader =
                item.uploadedBy ||
                item.createdBy?.name ||
                "Admin / Faculty";

              return (
                <li key={item._id}>
                  <Card padding="md" className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Megaphone className="h-4 w-4 text-primary" />
                          <p className="text-base font-semibold text-ink">
                            {item.title}
                          </p>
                          <Badge variant={priorityToBadge(item.priority)}>
                            {item.priority}
                          </Badge>
                          {item.category && (
                            <span className="rounded bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
                              {item.category}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs leading-relaxed text-muted">
                            {item.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(item.date).toLocaleDateString()} ·{" "}
                            {item.time}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {item.venue || "ECE Department"}
                          </span>
                          <span className="flex items-center gap-1">
                            <UserCheck className="h-3.5 w-3.5 text-primary" />
                            {uploader}
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0 gap-1.5 border border-line bg-surface"
                        onClick={() => handleDownload(item)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Doc
                      </Button>
                    </div>

                    {/* Inline Exam / Lab Timetable when present */}
                    {item.scheduleTable &&
                      Array.isArray(item.scheduleTable.columns) &&
                      item.scheduleTable.columns.length > 0 && (
                      <div className="overflow-x-auto rounded-lg border border-slate-300">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="bg-slate-900 text-white">
                              {item.scheduleTable.columns.map((col) => (
                                <th
                                  key={col}
                                  className="border border-slate-700 px-3 py-2.5 font-semibold"
                                >
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {item.scheduleTable.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className={
                                  rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"
                                }
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`border border-slate-200 px-3 py-2.5 align-top ${
                                      cIdx === 0
                                        ? "whitespace-nowrap font-semibold text-slate-900"
                                        : "text-slate-700"
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-muted">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      <span>Attachment:</span>
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        className="font-medium text-primary hover:underline"
                      >
                        {docName}
                      </button>
                      {item.documentSize && (
                        <span>· {item.documentSize}</span>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </StudentLayout>
  );
}
