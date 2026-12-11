import { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Download,
  Calculator,
  FileCheck2,
  Lock,
} from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Card } from "../../../shared/components/Card";
import { Badge } from "../../../shared/components/Badge";
import { Button } from "../../../shared/components/Button";
import { useAuth } from "../../../context/AuthContext";
import { academicsService } from "../../../shared/services/campusService";
import {
  MOCK_ACADEMIC_MARKS,
  MOCK_SUBJECT_ATTENDANCE,
} from "../data/studentMockData";

function getGradeInfo(total) {
  if (total >= 90) return { grade: "O", points: 10 };
  if (total >= 80) return { grade: "A+", points: 9 };
  if (total >= 70) return { grade: "A", points: 8 };
  if (total >= 60) return { grade: "B+", points: 7 };
  if (total >= 55) return { grade: "B", points: 6 };
  if (total >= 50) return { grade: "C", points: 5 };
  return { grade: "F", points: 0 };
}

export default function StudentAcademics() {
  const { user } = useAuth();
  const [marksList, setMarksList] = useState(MOCK_ACADEMIC_MARKS);
  const [notice, setNotice] = useState("");
  const previousCgpa = 8.42;

  useEffect(() => {
    academicsService
      .getMine()
      .then(({ data }) => {
        if (Array.isArray(data) && data.length > 0) {
          setMarksList(
            data.map((m) => ({
              code: m.courseCode,
              title: m.title,
              credits: m.credits,
              mse1: m.mse1,
              mse2: m.mse2,
              la: m.la,
              see: m.see,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const attendanceMap = useMemo(
    () => new Map(MOCK_SUBJECT_ATTENDANCE.map((a) => [a.code, a.rate])),
    []
  );

  const rows = useMemo(() => {
    return marksList.map((m) => {
      const cie = m.mse1 + m.mse2 + m.la;
      const total = cie + m.see;
      const ciePass = cie >= 25;
      const seePass = m.see >= 25;
      const attendance = attendanceMap.get(m.code) ?? 90;
      const attendanceEligible = attendance >= 85;
      const hallTicketEligible = ciePass && attendanceEligible;
      const { grade, points } =
        ciePass && seePass ? getGradeInfo(total) : { grade: "F", points: 0 };

      return {
        ...m,
        cie,
        total,
        ciePass,
        seePass,
        attendance,
        attendanceEligible,
        hallTicketEligible,
        grade,
        points,
      };
    });
  }, [marksList, attendanceMap]);

  const sgpaStats = useMemo(() => {
    const totalCredits = rows.reduce((sum, r) => sum + r.credits, 0);
    const weightedPoints = rows.reduce(
      (sum, r) => sum + r.credits * r.points,
      0
    );
    const sgpa = totalCredits ? (weightedPoints / totalCredits).toFixed(2) : "0.00";
    const cgpa = ((previousCgpa * 6 + parseFloat(sgpa)) / 7).toFixed(2);
    const eligibleCount = rows.filter((r) => r.hallTicketEligible).length;
    return {
      totalCredits,
      sgpa,
      cgpa,
      eligibleCount,
      shortageCount: rows.length - eligibleCount,
    };
  }, [rows]);

  const handleDownloadHallTicket = () => {
    const lines = [
      "NITTE MEENAKSHI INSTITUTE OF TECHNOLOGY — SEE HALL TICKET SUMMARY",
      `Student: ${user?.name || "Student"} (${user?.studentId || "1NT23EC042"})`,
      "Branch & Semester: ECE · VII Semester (2026-27 Odd)",
      "",
      "SUBJECT-WISE ELIGIBILITY:",
      "Code | Subject | CIE(/50) | Attendance | Status",
      "-".repeat(72),
      ...rows.map(
        (r) =>
          `${r.code} | ${r.title} | ${r.cie}/50 | ${r.attendance}% | ${
            r.hallTicketEligible
              ? "ELIGIBLE"
              : !r.attendanceEligible
                ? "ATTENDANCE SHORTAGE (<85%)"
                : "CIE SHORTAGE (<25)"
          }`
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${user?.studentId || "VII_ECE"}_Hall_Ticket_Eligibility.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
    setNotice("Hall ticket eligibility summary downloaded.");
    setTimeout(() => setNotice(""), 4000);
  };

  return (
    <StudentLayout title="Academics & Exams">
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <PageHeader
              title="Academics, Marks & Exam Eligibility"
              description="View your MSE-1, MSE-2, Learning Assessment (CIE), SEE marks, SGPA/CGPA, and Hall Ticket eligibility."
            />
            <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
              <Lock className="h-3 w-3" /> View-only · Updated by Faculty only
            </span>
          </div>
          <Button
            variant="primary"
            className="gap-2 self-start"
            onClick={handleDownloadHallTicket}
          >
            <Download className="h-4 w-4" /> Download Hall Ticket
          </Button>
        </div>

        {notice && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{sgpaStats.sgpa}</p>
              <p className="text-xs text-muted">
                Semester SGPA ({sgpaStats.totalCredits} credits)
              </p>
            </div>
          </Card>

          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{sgpaStats.cgpa}</p>
              <p className="text-xs text-muted">Cumulative CGPA (Sem 1–7)</p>
            </div>
          </Card>

          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">
                {sgpaStats.eligibleCount} / {rows.length}
              </p>
              <p className="text-xs text-muted">Hall Ticket Eligible</p>
            </div>
          </Card>

          <Card padding="md" className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-100 p-2.5 text-slate-700">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-ink">{previousCgpa}</p>
              <p className="text-xs text-muted">Previous CGPA (Sem 1–6)</p>
            </div>
          </Card>
        </div>

        {/* Marks & CIE/SEE Table (Read-only) */}
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-line bg-surface px-5 py-3.5">
            <h2 className="text-base font-semibold text-ink">
              CIE & SEE Marks Record
            </h2>
            <p className="text-xs text-muted">
              Minimum pass requirement: 25/50 in CIE and 25/50 in SEE.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="border border-slate-700 px-3 py-2.5 font-semibold">
                    Course
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    Credits
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    MSE 1 (/15)
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    MSE 2 (/15)
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    LA (/20)
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    CIE (/50)
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    SEE (/50)
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    Total (/100)
                  </th>
                  <th className="border border-slate-700 px-3 py-2.5 text-center font-semibold">
                    Grade
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr
                    key={r.code}
                    className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                  >
                    <td className="border border-slate-200 px-3 py-2.5">
                      <span className="font-mono font-bold text-primary">
                        {r.code}
                      </span>
                      <p className="font-medium text-ink">{r.title}</p>
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center font-medium text-ink">
                      {r.credits}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center text-muted">
                      {r.mse1}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center text-muted">
                      {r.mse2}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center text-muted">
                      {r.la}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center font-bold">
                      <span
                        className={
                          r.ciePass ? "text-emerald-700" : "text-rose-700"
                        }
                      >
                        {r.cie}
                      </span>
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center font-medium text-ink">
                      {r.see}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center font-bold text-ink">
                      {r.total}
                    </td>
                    <td className="border border-slate-200 px-3 py-2.5 text-center">
                      <Badge
                        variant={
                          r.grade === "F"
                            ? "danger"
                            : r.points >= 9
                              ? "success"
                              : "primary"
                        }
                      >
                        {r.grade} ({r.points})
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Hall Ticket & Exam Eligibility Card */}
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">
                SEE Hall Ticket & Exam Eligibility
              </h2>
              <p className="text-xs text-muted">
                Requires both Attendance ≥ 85% and CIE ≥ 25/50 per subject
              </p>
            </div>
            {sgpaStats.shortageCount > 0 && (
              <Badge variant="danger">
                {sgpaStats.shortageCount} Subject(s) Not Eligible
              </Badge>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => (
              <div
                key={r.code}
                className={`rounded-lg border p-3.5 text-xs ${
                  r.hallTicketEligible
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-rose-200 bg-rose-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-ink">
                      {r.code}
                    </span>
                    <p className="font-semibold text-ink">{r.title}</p>
                  </div>
                  {r.hallTicketEligible ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                  )}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-muted">
                  <span>CIE: {r.cie}/50</span>
                  <span>Attendance: {r.attendance}%</span>
                </div>
                <p
                  className={`mt-1.5 font-semibold ${
                    r.hallTicketEligible ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {r.hallTicketEligible
                    ? "Eligible for SEE Hall Ticket"
                    : !r.attendanceEligible
                      ? "Shortage: Attendance below 85%"
                      : "Shortage: CIE below 25"}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </StudentLayout>
  );
}
