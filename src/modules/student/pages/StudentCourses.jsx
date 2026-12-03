import React, { useState, useEffect } from "react";
import { StudentLayout } from "../layouts/StudentLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { useAuth } from "../../../context/AuthContext";
import { BookOpen, Users, Calendar, MapPin, CheckCircle, PlusCircle, Loader2, Sparkles, RefreshCw } from "lucide-react";

export default function StudentCourses() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [enrollingId, setEnrollingId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    fetchCourses();
  }, [user]);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/courses", {
        headers: { Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Could not load courses");
      setCourses(Array.isArray(json.data) ? json.data : []);
      setLoadError("");
    } catch (err) {
      console.error("Failed to fetch student courses from backend:", err);
      setCourses([]);
      setLoadError(err.message || "Could not load courses from the campus database.");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEnrollment = async (course) => {
    setEnrollingId(course._id);
    try {
      const res = await fetch(`/api/courses/${course._id}/enroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("ic_token") || ""}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Could not update enrollment");
      setNotice({ type: "success", text: json.message });
      await fetchCourses();
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not update enrollment" });
    } finally {
      setEnrollingId(null);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  return (
    <StudentLayout title="Course Enrollment">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <PageHeader
            title="Course Catalog & Registration"
            description="Browse department subjects, view live enrollment counts, and manage your academic course enrollments."
          />
          <button
            onClick={fetchCourses}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-card hover:bg-surface text-ink text-xs font-semibold shadow-xs transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Sync Catalog</span>
          </button>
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

        {loadError && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{loadError}</p>}

        {loading && courses.length === 0 ? (
          <div className="flex items-center justify-center py-16 gap-2 text-xs text-muted">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span>Loading course catalog from campus database...</span>
          </div>
        ) : (
          courses.length === 0 ? (
            <div className="rounded-lg border border-line bg-card p-8 text-center text-sm text-muted">
              {loadError ? "Course data could not be loaded." : "No courses are available in the campus database yet."}
            </div>
          ) :
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const isEnrolled = c.isEnrolled;
              const isFull = c.enrolledCount >= c.capacity && !isEnrolled;

              return (
                <div
                  key={c._id}
                  className={`rounded-lg border bg-card p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 ${
                    isEnrolled ? "border-primary/40 bg-primary/5" : "border-line"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded bg-primary/10 text-primary font-mono font-bold text-xs">
                        {c.code}
                      </span>
                      {isEnrolled ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Enrolled
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-muted bg-surface px-2 py-0.5 rounded border border-line">
                          {c.enrolledCount} / {c.capacity} Enrolled
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-ink leading-snug">{c.title}</h3>
                      <p className="text-xs text-muted line-clamp-2 mt-1">{c.description}</p>
                    </div>

                    <div className="space-y-1.5 text-xs text-muted pt-2 border-t border-line font-medium">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-primary shrink-0" />
                        <span>Instructor: <strong className="text-ink font-semibold">{c.instructorName}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary shrink-0" />
                        <span>Room: <strong className="text-ink font-semibold">{c.room}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-primary shrink-0" />
                        <span>Schedule: <strong className="text-ink font-semibold">{c.schedule}</strong></span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleEnrollment(c)}
                    disabled={enrollingId === c._id || isFull}
                    className={`w-full py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-xs ${
                      isEnrolled
                        ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 border border-rose-500/30"
                        : isFull
                          ? "bg-surface text-muted cursor-not-allowed border border-line"
                          : "bg-primary hover:bg-primary/95 text-white"
                    }`}
                  >
                    {enrollingId === c._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isEnrolled ? (
                      <span>Drop Course</span>
                    ) : isFull ? (
                      <span>Class Full ({c.capacity})</span>
                    ) : (
                      <>
                        <PlusCircle className="w-4 h-4" />
                        <span>Enroll in Subject</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
