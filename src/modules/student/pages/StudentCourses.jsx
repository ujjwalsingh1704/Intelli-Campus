import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Modal } from "../../../shared/components/Modal";
import { Input } from "../../../shared/components/Input";
import { Button } from "../../../shared/components/Button";
import { studentService } from "../services/studentService";
import {
  RICH_COURSES,
  getStoredEnrolledIds,
  setStoredEnrolledIds,
} from "../data/studentCoursesData";
import {
  Calendar,
  MapPin,
  CheckCircle,
  PlusCircle,
  Loader2,
  UserCheck,
  RefreshCw,
  Search,
  AlertTriangle,
  KeyRound,
  FolderOpen,
} from "lucide-react";

export default function StudentCourses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [enrollingId, setEnrollingId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Enrollment key modal state
  const [keyModalCourse, setKeyModalCourse] = useState(null);
  const [enrollmentKeyInput, setEnrollmentKeyInput] = useState("");
  const [keyError, setKeyError] = useState("");

  const fetchCoursesAndAttendance = async () => {
    setLoading(true);
    try {
      const [coursesRes, attendanceRes] = await Promise.all([
        studentService.getCourses().catch(() => ({ data: { data: [] } })),
        studentService.getMyAttendance().catch(() => ({ data: [] })),
      ]);

      const apiCourses = Array.isArray(coursesRes.data?.data)
        ? coursesRes.data.data
        : [];
      const storedEnrolled = new Set(getStoredEnrolledIds());

      // Merge rich local catalog with any backend courses (avoiding duplicate codes)
      const apiByCode = new Map(
        apiCourses.map((c) => [String(c.code || "").toUpperCase(), c])
      );
      const merged = RICH_COURSES.map((rc) => {
        const apiMatch = apiByCode.get(rc.code.toUpperCase());
        const isEnrolled =
          Boolean(apiMatch?.isEnrolled) || storedEnrolled.has(rc._id);
        return {
          ...rc,
          ...(apiMatch ? { backendId: apiMatch._id } : {}),
          isEnrolled,
          enrolledCount:
            (apiMatch?.enrolledCount ?? rc.enrolledCount) +
            (storedEnrolled.has(rc._id) && !apiMatch?.isEnrolled ? 1 : 0),
        };
      });

      for (const ac of apiCourses) {
        if (
          !RICH_COURSES.some(
            (rc) => rc.code.toUpperCase() === String(ac.code || "").toUpperCase()
          )
        ) {
          merged.push({
            ...ac,
            enrollmentKey: ac.enrollmentKey || `${ac.code}2026`,
            isBackendOnly: true,
          });
        }
      }

      setCourses(merged);
      setAttendanceRecords(
        Array.isArray(attendanceRes.data) ? attendanceRes.data : []
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoursesAndAttendance();
  }, []);

  const openEnrollModal = (course) => {
    setKeyModalCourse(course);
    setEnrollmentKeyInput("");
    setKeyError("");
  };

  const handleConfirmEnroll = async (e) => {
    e.preventDefault();
    if (!keyModalCourse) return;

    const expectedKey = String(keyModalCourse.enrollmentKey || "").trim();
    const enteredKey = enrollmentKeyInput.trim();
    if (expectedKey && enteredKey.toLowerCase() !== expectedKey.toLowerCase()) {
      setKeyError("Invalid enrollment key. Please check with your instructor.");
      return;
    }

    setEnrollingId(keyModalCourse._id);
    try {
      if (keyModalCourse.backendId || keyModalCourse.isBackendOnly) {
        await studentService.toggleCourseEnrollment(
          keyModalCourse.backendId || keyModalCourse._id
        );
      }
      const nextStored = Array.from(
        new Set([...getStoredEnrolledIds(), keyModalCourse._id])
      );
      setStoredEnrolledIds(nextStored);

      setNotice({
        type: "success",
        text: `Enrolled in ${keyModalCourse.code} — ${keyModalCourse.title}. Click "Open" to view course content.`,
      });
      setKeyModalCourse(null);
      setEnrollmentKeyInput("");
      await fetchCoursesAndAttendance();
    } catch (err) {
      setKeyError(
        err?.response?.data?.message ||
          err.message ||
          "Could not complete enrollment."
      );
    } finally {
      setEnrollingId(null);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  const handleDropCourse = async (course) => {
    setEnrollingId(course._id);
    try {
      if (course.backendId || course.isBackendOnly) {
        await studentService.toggleCourseEnrollment(
          course.backendId || course._id
        );
      }
      const nextStored = getStoredEnrolledIds().filter(
        (id) => id !== course._id
      );
      setStoredEnrolledIds(nextStored);
      setNotice({
        type: "success",
        text: `Dropped ${course.code} — ${course.title}.`,
      });
      await fetchCoursesAndAttendance();
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err?.response?.data?.message ||
          err.message ||
          "Could not drop course.",
      });
    } finally {
      setEnrollingId(null);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const attendanceByCourse = useMemo(() => {
    const map = {};
    for (const r of attendanceRecords) {
      const courseId = r.courseId?._id || r.courseId;
      if (!courseId) continue;
      const key = String(courseId);
      if (!map[key]) map[key] = { present: 0, total: 0 };
      map[key].total += 1;
      if (r.status === "present") map[key].present += 1;
    }
    return map;
  }, [attendanceRecords]);

  const enrolledCount = useMemo(
    () => courses.filter((c) => c.isEnrolled).length,
    [courses]
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (filter === "enrolled" && !c.isEnrolled) return false;
      if (!q) return true;
      return (
        c.code?.toLowerCase().includes(q) ||
        c.title?.toLowerCase().includes(q) ||
        c.instructorName?.toLowerCase().includes(q)
      );
    });
  }, [courses, filter, search]);

  return (
    <StudentLayout title="Courses">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Course Catalog & Enrollment"
            description="Enroll with your course enrollment key and open full unit materials, outcomes, and assessments."
          />
          <button
            type="button"
            onClick={fetchCoursesAndAttendance}
            disabled={loading}
            className="flex items-center gap-1.5 self-start rounded-md border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink shadow-xs transition-colors hover:bg-surface"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Sync Catalog</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: `All Courses (${courses.length})` },
              { id: "enrolled", label: `My Enrolled (${enrolledCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? "bg-primary text-white"
                    : "bg-surface text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, title, teacher..."
              className="w-full rounded-md border border-line bg-surface py-1.5 pl-9 pr-3 text-xs text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {notice && (
          <div
            className={`flex items-center justify-between rounded-md border p-3.5 text-xs font-medium ${
              notice.type === "success"
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700"
                : "border-rose-500/20 bg-rose-500/10 text-rose-700"
            }`}
          >
            <span>{notice.text}</span>
          </div>
        )}

        {loading && courses.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs text-muted">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span>Loading course catalog...</span>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-lg border border-line bg-card p-8 text-center text-sm text-muted">
            {filter === "enrolled"
              ? "You are not enrolled in any courses yet."
              : "No courses match your search."}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((c) => {
              const isEnrolled = c.isEnrolled;
              const isFull = c.enrolledCount >= c.capacity && !isEnrolled;
              const att = attendanceByCourse[String(c.backendId || c._id)];
              const attRate = att
                ? Math.round((att.present / att.total) * 100)
                : null;
              const isAtRisk = attRate !== null && attRate < 85;

              return (
                <div
                  key={c._id}
                  className={`flex flex-col justify-between space-y-4 rounded-lg border bg-card p-5 shadow-sm transition-all hover:shadow-md ${
                    isEnrolled ? "border-primary/40 bg-primary/5" : "border-line"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary">
                        {c.code}
                      </span>
                      {isEnrolled ? (
                        <span className="flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle className="h-3.5 w-3.5" /> Enrolled
                        </span>
                      ) : (
                        <span className="rounded border border-line bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
                          {c.enrolledCount} / {c.capacity} Enrolled
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-bold leading-snug text-ink">
                        {c.title}
                      </h3>
                      {c.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted">
                          {c.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-line pt-2 text-xs font-medium text-muted">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 shrink-0 text-primary" />
                        <span>
                          Created by:{" "}
                          <strong className="font-semibold text-ink">
                            {c.instructorName || "Faculty"}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-primary" />
                        <span>
                          Cabin:{" "}
                          <strong className="font-semibold text-ink">
                            {c.cabin || c.room || "TBA"}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-primary" />
                        <span>
                          Schedule:{" "}
                          <strong className="font-semibold text-ink">
                            {c.schedule || "TBA"}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {isEnrolled && att && (
                      <div
                        className={`rounded-md border px-3 py-2 text-xs ${
                          isAtRisk
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span className="flex items-center gap-1">
                            {isAtRisk && (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            )}
                            Attendance
                          </span>
                          <span>
                            {attRate}% ({att.present}/{att.total})
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {isEnrolled ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/student/courses/${c._id}`)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-primary/90"
                      >
                        <FolderOpen className="h-4 w-4" />
                        <span>Open</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDropCourse(c)}
                        disabled={enrollingId === c._id}
                        className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20"
                      >
                        {enrollingId === c._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Drop"
                        )}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openEnrollModal(c)}
                      disabled={enrollingId === c._id || isFull}
                      className={`flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-semibold shadow-xs transition-all ${
                        isFull
                          ? "cursor-not-allowed border border-line bg-surface text-muted"
                          : "bg-primary text-white hover:bg-primary/95"
                      }`}
                    >
                      {isFull ? (
                        <span>Class Full ({c.capacity})</span>
                      ) : (
                        <>
                          <PlusCircle className="h-4 w-4" />
                          <span>Enroll in Subject</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Enrollment Key Modal */}
        <Modal
          isOpen={keyModalCourse !== null}
          onClose={() => setKeyModalCourse(null)}
          title={`Enroll in ${keyModalCourse?.code || ""}`}
          maxWidth="sm"
        >
          <form onSubmit={handleConfirmEnroll} className="space-y-4">
            <div className="rounded-md border border-line bg-surface p-3 text-xs space-y-1">
              <p className="font-semibold text-ink">{keyModalCourse?.title}</p>
              <p className="text-muted">
                Instructor:{" "}
                <span className="font-medium text-ink">
                  {keyModalCourse?.instructorName}
                </span>
              </p>
              <p className="text-muted">
                Enrollment Key (demo):{" "}
                <code className="rounded bg-primary/10 px-1.5 py-0.5 font-mono font-bold text-primary">
                  {keyModalCourse?.enrollmentKey}
                </code>
              </p>
            </div>

            <div>
              <Input
                label="Enrollment Key"
                icon={<KeyRound className="h-4 w-4" />}
                value={enrollmentKeyInput}
                onChange={(e) => {
                  setEnrollmentKeyInput(e.target.value);
                  setKeyError("");
                }}
                placeholder="Enter course enrollment key"
                required
              />
              {keyError && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {keyError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setKeyModalCourse(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={enrollingId === keyModalCourse?._id}
              >
                {enrollingId === keyModalCourse?._id
                  ? "Enrolling..."
                  : "Enroll me"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </StudentLayout>
  );
}
