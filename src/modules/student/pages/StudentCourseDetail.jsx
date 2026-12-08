import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Folder,
  FileText,
  Lock,
  MessageSquare,
  ClipboardList,
  BookOpen,
  CheckSquare,
  Presentation,
  UserCheck,
  Download,
  Upload,
} from "lucide-react";
import { StudentLayout } from "../layouts/StudentLayout";
import { Card } from "../../../shared/components/Card";
import { Badge } from "../../../shared/components/Badge";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { RICH_COURSES, getStoredEnrolledIds } from "../data/studentCoursesData";
import api from "../../../shared/services/api";
import { assignmentService } from "../../../shared/services/campusService";
import { triggerAssignmentDownload } from "./StudentAssignments";

function CollapsibleSection({ id, title, isOpen, onToggle, children }) {
  return (
    <Card padding="none" className="overflow-hidden">
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="flex w-full items-center justify-between bg-card px-5 py-4 text-left transition-colors hover:bg-surface"
      >
        <div className="flex items-center gap-2.5">
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-primary" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted" />
          )}
          <h2 className="text-base font-semibold text-ink">{title}</h2>
        </div>
      </button>
      {isOpen && (
        <div className="border-t border-line bg-card px-5 py-4 space-y-4">
          {children}
        </div>
      )}
    </Card>
  );
}

function ResourceIcon({ type }) {
  if (type === "PPT") return <Presentation className="h-4 w-4 text-amber-600" />;
  if (type === "PDF") return <FileText className="h-4 w-4 text-rose-600" />;
  if (type === "Assignment") return <ClipboardList className="h-4 w-4 text-blue-600" />;
  if (type === "Quiz") return <CheckSquare className="h-4 w-4 text-emerald-600" />;
  if (type === "Lesson") return <BookOpen className="h-4 w-4 text-violet-600" />;
  return <FileText className="h-4 w-4 text-primary" />;
}

export default function StudentCourseDetail() {
  const { courseId } = useParams();
  const staticCourse = useMemo(
    () => RICH_COURSES.find((c) => c._id === courseId) || null,
    [courseId]
  );
  const [backendCourse, setBackendCourse] = useState(null);
  const [loadingCourse, setLoadingCourse] = useState(!staticCourse);

  useEffect(() => {
    if (staticCourse) {
      setLoadingCourse(false);
      return;
    }
    setLoadingCourse(true);
    api
      .get(`/courses/${courseId}`)
      .then(({ data }) => {
        const c = data?.data;
        if (!c) {
          setBackendCourse(null);
          return;
        }
        setBackendCourse({
          ...c,
          academicYear: c.academicYear || "2026_27",
          semester: c.semester || "7",
          batch: c.batch || "ECE",
          startDate: c.startDate || "3rd Aug 2026",
          endDate: c.endDate || "24th Nov 2026",
          prerequisites: c.prerequisites || "Department prerequisites apply.",
          courseOutcomes: Array.isArray(c.courseOutcomes) ? c.courseOutcomes : [],
          courseFileFolders: [
            "C1_Academic_Calendar",
            "C2_Department_Calendar",
            "C3_List_of_Students",
            "C4_Class_Time_Table",
            "C5_Personal_Time_table",
          ],
          assessmentFolders: [
            "C10_Internal_Assesment_QP& Solution_all_MSE",
            "C12_Rubrics_for_Practical",
            "C15_SEE_QP& Solution",
            "C17_CIE_Ledger",
          ],
          teachingFolders: [
            "C6_Activity_on_First_Hour",
            "C7_BoS/AC_Approved_Syllabus_Copy",
            "C8_Lesson_Plan/Work_Done",
            "C14_Question_Bank",
            "C16_Attendance_Theory&Lab",
          ],
          units: Array.isArray(c.units) ? c.units : [],
          sectionA: Array.isArray(c.sectionA) ? c.sectionA : [],
        });
      })
      .catch(() => setBackendCourse(null))
      .finally(() => setLoadingCourse(false));
  }, [courseId, staticCourse]);

  const baseCourse = staticCourse || backendCourse;
  const [courseAssignments, setCourseAssignments] = useState([]);

  useEffect(() => {
    if (!baseCourse?.code) return;
    assignmentService
      .getAll()
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setCourseAssignments(
          list.filter(
            (a) =>
              String(a.course || "").toUpperCase() ===
              String(baseCourse.code).toUpperCase()
          )
        );
      })
      .catch(() => setCourseAssignments([]));
  }, [baseCourse?.code]);

  const course = useMemo(() => {
    if (!baseCourse) return null;
    if (courseAssignments.length === 0) return baseCourse;
    const updatedUnits = (baseCourse.units || []).map((u) => {
      const matching = courseAssignments.filter(
        (a) => String(a.unit || "u1").toLowerCase() === String(u.id).toLowerCase()
      );
      if (matching.length === 0) return u;
      const existingNames = new Set((u.resources || []).map((r) => r.name));
      const additions = matching
        .filter((a) => !existingNames.has(a.title))
        .map((a) => ({
          assignmentId: a._id,
          name: a.title,
          type: "Assignment",
          meta: `Due: ${new Date(a.dueDate).toLocaleDateString()}`,
        }));
      return {
        ...u,
        resources: [...(u.resources || []), ...additions],
      };
    });
    return { ...baseCourse, units: updatedUnits };
  }, [baseCourse, courseAssignments]);

  const isEnrolled = useMemo(() => {
    if (!course) return false;
    return (
      Boolean(course.isEnrolled) ||
      getStoredEnrolledIds().includes(course._id)
    );
  }, [course]);

  const allSectionIds = useMemo(() => {
    if (!course) return [];
    return [
      "general",
      "course-file",
      "assessment",
      "teaching",
      ...course.units.map((u) => u.id),
      "section-a",
    ];
  }, [course]);

  const [openSections, setOpenSections] = useState(() =>
    allSectionIds.reduce((acc, id) => ({ ...acc, [id]: true }), {})
  );
  const [uploadTarget, setUploadTarget] = useState(null);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadedMap, setUploadedMap] = useState({});

  const handleCourseAssignmentUpload = async (e) => {
    e.preventDefault();
    if (!uploadTarget || !uploadFile) return;
    if (uploadTarget.assignmentId) {
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("fileName", uploadFile.name);
      fd.append("fileSize", `${Math.max(1, Math.round(uploadFile.size / 1024))} KB`);
      await assignmentService.submit(uploadTarget.assignmentId, fd).catch(() => {});
    }
    setUploadedMap((prev) => ({ ...prev, [uploadTarget.name]: uploadFile.name }));
    setUploadTarget(null);
    setUploadFile(null);
  };

  const allExpanded = allSectionIds.every((id) => openSections[id]);

  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAll = () => {
    const nextState = !allExpanded;
    setOpenSections(
      allSectionIds.reduce((acc, id) => ({ ...acc, [id]: nextState }), {})
    );
  };

  if (loadingCourse) {
    return (
      <StudentLayout title="Loading Course...">
        <div className="mx-auto max-w-4xl py-12 text-center text-sm text-muted">
          Loading course content...
        </div>
      </StudentLayout>
    );
  }

  if (!course) {
    return (
      <StudentLayout title="Course Not Found">
        <div className="mx-auto max-w-4xl space-y-4">
          <Link
            to="/student/courses"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Courses
          </Link>
          <Card padding="lg" className="text-center text-sm text-muted">
            This course could not be found.
          </Card>
        </div>
      </StudentLayout>
    );
  }

  if (!isEnrolled) {
    return (
      <StudentLayout title={course.code}>
        <div className="mx-auto max-w-3xl space-y-4">
          <Link
            to="/student/courses"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Courses
          </Link>
          <Card padding="lg" className="space-y-3 text-center">
            <Lock className="mx-auto h-8 w-8 text-amber-600" />
            <h2 className="text-lg font-semibold text-ink">
              Enrollment Required
            </h2>
            <p className="text-sm text-muted">
              Please enroll in <strong>{course.code} — {course.title}</strong>{" "}
              using its enrollment key to access course materials.
            </p>
            <div>
              <Link to="/student/courses" className="btn-primary inline-flex">
                Go to Enrollment
              </Link>
            </div>
          </Card>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout title={`${course.code} · Course Content`}>
      <div className="mx-auto max-w-5xl space-y-5 pb-10">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Link
              to="/student/courses"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Courses
            </Link>
            <h1 className="text-xl font-bold text-ink">
              {course.code}: {course.title}
            </h1>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <UserCheck className="h-3.5 w-3.5 text-primary" />
              Created by:{" "}
              <strong className="text-ink">{course.instructorName}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="self-start rounded-md border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-ink shadow-xs transition-colors hover:bg-surface"
          >
            {allExpanded ? "Collapse all" : "Expand all"}
          </button>
        </div>

        {/* General */}
        <CollapsibleSection
          id="general"
          title="General"
          isOpen={Boolean(openSections["general"])}
          onToggle={toggleSection}
        >
          <div className="grid gap-3 rounded-lg border border-line bg-surface p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <span className="text-muted">Course Title:</span>{" "}
              <strong className="text-ink">{course.title}</strong>
            </div>
            <div>
              <span className="text-muted">Course Code:</span>{" "}
              <strong className="text-ink">{course.code}</strong>
            </div>
            <div>
              <span className="text-muted">Created By:</span>{" "}
              <strong className="text-ink">{course.instructorName}</strong>
            </div>
            <div>
              <span className="text-muted">Cabin:</span>{" "}
              <strong className="text-ink">{course.cabin || course.room || "TBA"}</strong>
            </div>
            <div>
              <span className="text-muted">Academic Year:</span>{" "}
              <strong className="text-ink">{course.academicYear}</strong>
            </div>
            <div>
              <span className="text-muted">Semester:</span>{" "}
              <strong className="text-ink">{course.semester}</strong>
            </div>
            <div>
              <span className="text-muted">Batch:</span>{" "}
              <strong className="text-ink">{course.batch}</strong>
            </div>
            <div>
              <span className="text-muted">Start Date:</span>{" "}
              <strong className="text-ink">{course.startDate}</strong>
            </div>
            <div>
              <span className="text-muted">End Date:</span>{" "}
              <strong className="text-ink">{course.endDate}</strong>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-semibold text-ink">Course Description</h3>
            <p className="leading-relaxed text-muted">{course.description}</p>
            <p className="pt-1 text-xs text-muted">
              <strong className="text-ink">Prerequisites:</strong>{" "}
              {course.prerequisites}
            </p>
          </div>

          <div className="space-y-2 border-t border-line pt-3">
            <div className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm">
              <MessageSquare className="h-4 w-4 text-primary" />
              <span className="font-medium text-ink">Announcements Forum</span>
            </div>

            <div className="flex flex-col gap-1 rounded-md border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-amber-600" />
                <span className="font-medium text-ink">
                  Course_File_AuditChecklist
                </span>
              </div>
              <span className="text-xs font-medium text-amber-800">
                Not available unless: You belong to IQAC
              </span>
            </div>
          </div>
        </CollapsibleSection>

        {/* Course File */}
        <CollapsibleSection
          id="course-file"
          title="Course File"
          isOpen={Boolean(openSections["course-file"])}
          onToggle={toggleSection}
        >
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-ink">Course Outcomes</h3>
            <p className="text-xs text-muted">
              On completion of the course, students will be able to:
            </p>
            <ul className="space-y-1.5 text-sm text-ink">
              {course.courseOutcomes.map((co) => (
                <li
                  key={co}
                  className="rounded-md border border-line bg-surface px-3 py-2 text-xs leading-relaxed"
                >
                  {co}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-2 pt-2 sm:grid-cols-2">
            {course.courseFileFolders.map((folder) => (
              <div
                key={folder}
                className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-xs font-medium text-ink hover:bg-surface"
              >
                <span className="flex items-center gap-2 truncate">
                  <Folder className="h-4 w-4 shrink-0 text-blue-600" />
                  <span className="truncate">{folder}</span>
                </span>
                <Badge variant="neutral">Folder</Badge>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Assessment Component */}
        <CollapsibleSection
          id="assessment"
          title="Assessment Component"
          isOpen={Boolean(openSections["assessment"])}
          onToggle={toggleSection}
        >
          <div className="grid gap-4 rounded-lg border border-line bg-surface p-4 text-xs sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="font-semibold text-ink">
                Continuous Internal Evaluation (CIE) — Max Marks: 50
              </p>
              <ul className="list-disc space-y-1 pl-4 text-muted">
                <li>MSE 1: 15 Marks</li>
                <li>MSE 2: 15 Marks</li>
                <li>Learning Assessment Components: 20 Marks</li>
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-ink">
                Semester End Examination (SEE) — Max Marks: 50
              </p>
              <ul className="list-disc space-y-1 pl-4 text-muted">
                <li>One final exam for 50 Marks</li>
                <li>Total Max Marks (CIE + SEE): 100</li>
                <li>Minimum Pass Marks (25 CIE + 25 SEE): 50</li>
              </ul>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {course.assessmentFolders.map((folder) => (
              <div
                key={folder}
                className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-xs font-medium text-ink hover:bg-surface"
              >
                <span className="flex items-center gap-2 truncate">
                  <Folder className="h-4 w-4 shrink-0 text-amber-600" />
                  <span className="truncate">{folder}</span>
                </span>
                <Badge variant="neutral">Folder</Badge>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Teaching and Learning Activity */}
        <CollapsibleSection
          id="teaching"
          title="Teaching and Learning Activity"
          isOpen={Boolean(openSections["teaching"])}
          onToggle={toggleSection}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {course.teachingFolders.map((folder) => (
              <div
                key={folder}
                className="flex items-center justify-between rounded-md border border-line px-3 py-2 text-xs font-medium text-ink hover:bg-surface"
              >
                <span className="flex items-center gap-2 truncate">
                  <Folder className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="truncate">{folder}</span>
                </span>
                <Badge variant="neutral">Folder</Badge>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Units 1 - 5 */}
        {course.units.map((unit) => (
          <CollapsibleSection
            key={unit.id}
            id={unit.id}
            title={unit.title}
            isOpen={Boolean(openSections[unit.id])}
            onToggle={toggleSection}
          >
            <p className="text-xs font-semibold text-primary">{unit.meta}</p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
              {unit.content}
            </p>
            {unit.resources?.length > 0 && (
              <div className="space-y-2 border-t border-line pt-3">
                {unit.resources.map((res) => (
                  <div
                    key={res.name}
                    className="flex flex-col gap-1 rounded-md border border-line bg-surface px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <ResourceIcon type={res.type} />
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          {res.name}
                        </p>
                        {res.meta && (
                          <p className="text-[11px] text-muted">{res.meta}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {res.type === "Assignment" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              triggerAssignmentDownload({
                                course: course.code,
                                title: res.name,
                                dueDate: new Date().toISOString(),
                                description: res.meta || unit.content,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-line bg-card px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface"
                          >
                            <Download className="h-3.5 w-3.5" /> Download
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setUploadTarget({
                                assignmentId: res.assignmentId,
                                name: res.name,
                                meta: res.meta,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-primary/90"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            {uploadedMap[res.name] ? "Uploaded" : "Upload"}
                          </button>
                        </>
                      ) : (
                        <Badge variant="neutral">{res.type}</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CollapsibleSection>
        ))}

        {/* Slow Learners Support - Section A only */}
        <CollapsibleSection
          id="section-a"
          title="Slow Learners Support · Section A"
          isOpen={Boolean(openSections["section-a"])}
          onToggle={toggleSection}
        >
          <div className="space-y-2">
            {course.sectionA.map((item) => (
              <div
                key={item.name}
                className="flex flex-col gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5">
                    <ResourceIcon type={item.type} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-muted">
                      Opened: {item.opened} · {item.dueOrClosed}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {item.type === "Assignment" ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          triggerAssignmentDownload({
                            course: course.code,
                            title: item.name,
                            dueDate: new Date().toISOString(),
                            description: `Opened: ${item.opened} · ${item.dueOrClosed}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-card px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadTarget({
                            name: item.name,
                            meta: `Opened: ${item.opened} · ${item.dueOrClosed}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-primary/90"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadedMap[item.name] ? "Uploaded" : "Upload"}
                      </button>
                    </>
                  ) : (
                    <Badge variant="primary">{item.type}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      </div>

      <Modal
        isOpen={uploadTarget !== null}
        onClose={() => {
          setUploadTarget(null);
          setUploadFile(null);
        }}
        title={`Upload: ${uploadTarget?.name || "Assignment"}`}
        maxWidth="md"
      >
        <form onSubmit={handleCourseAssignmentUpload} className="space-y-4">
          {uploadTarget?.meta && (
            <p className="rounded-md border border-line bg-surface p-3 text-xs text-muted">
              {uploadTarget.meta}
            </p>
          )}
          <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line bg-card transition-colors hover:bg-surface">
            <Upload className="mb-2 h-7 w-7 text-muted" />
            <p className="text-sm font-medium text-ink">
              {uploadFile ? uploadFile.name : "Click to select file to upload"}
            </p>
            <input
              type="file"
              className="hidden"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              required
            />
          </label>
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setUploadTarget(null);
                setUploadFile(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!uploadFile}>
              Add submission
            </Button>
          </div>
        </form>
      </Modal>
    </StudentLayout>
  );
}
