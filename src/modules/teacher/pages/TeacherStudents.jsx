import { useEffect, useState } from "react";
import { Award } from "lucide-react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { DataTable } from "../../../shared/components/DataTable";
import { Modal } from "../../../shared/components/Modal";
import { Button } from "../../../shared/components/Button";
import { teacherService } from "../services/teacherService";
import { academicsService } from "../../../shared/services/campusService";
import { MOCK_ACADEMIC_MARKS } from "../../student/data/studentMockData";

export default function TeacherStudents() {
  const [students, setStudents] = useState([]);
  const [activeStudent, setActiveStudent] = useState(null);
  const [marksForm, setMarksForm] = useState([]);
  const [loadingMarks, setLoadingMarks] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    teacherService
      .getStudents()
      .then(({ data }) => setStudents(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const openMarksModal = async (student) => {
    setActiveStudent(student);
    setLoadingMarks(true);
    try {
      const { data } = await academicsService.getForStudent(student._id);
      if (Array.isArray(data) && data.length > 0) {
        setMarksForm(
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
      } else {
        setMarksForm(MOCK_ACADEMIC_MARKS.map((m) => ({ ...m })));
      }
    } catch {
      setMarksForm(MOCK_ACADEMIC_MARKS.map((m) => ({ ...m })));
    } finally {
      setLoadingMarks(false);
    }
  };

  const updateMarkField = (code, field, value, max) => {
    const num = Math.min(max, Math.max(0, Number(value) || 0));
    setMarksForm((prev) =>
      prev.map((m) => (m.code === code ? { ...m, [field]: num } : m))
    );
  };

  const handleSaveMarks = async (e) => {
    e.preventDefault();
    if (!activeStudent) return;
    setSaving(true);
    try {
      await academicsService.updateForStudent(activeStudent._id, marksForm);
      setNotice(`Updated academic marks for ${activeStudent.name}.`);
      setActiveStudent(null);
      setTimeout(() => setNotice(""), 4000);
    } catch (err) {
      setNotice(
        err?.response?.data?.message || "Failed to update student marks."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <TeacherLayout title="Students">
      <div className="mx-auto max-w-5xl space-y-4">
        <PageHeader
          title="Students"
          description="Roster for your department courses and academic marks management"
        />

        {notice && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {notice}
          </div>
        )}

        <DataTable
          data={students}
          columns={[
            { key: "name", header: "Name" },
            { key: "email", header: "Email" },
            { key: "studentId", header: "Student ID" },
            { key: "year", header: "Year" },
            {
              key: "actions",
              header: "Academics",
              render: (student) => (
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1.5 border border-line"
                  onClick={() => openMarksModal(student)}
                >
                  <Award className="h-3.5 w-3.5" /> Update Marks
                </Button>
              ),
            },
          ]}
          emptyMessage="No students in your department yet"
        />

        <Modal
          isOpen={activeStudent !== null}
          onClose={() => setActiveStudent(null)}
          title={`Update Marks · ${activeStudent?.name || ""}`}
          maxWidth="lg"
        >
          {loadingMarks ? (
            <p className="py-8 text-center text-sm text-muted">
              Loading student marks...
            </p>
          ) : (
            <form onSubmit={handleSaveMarks} className="space-y-4">
              <div className="overflow-x-auto rounded-md border border-line">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-surface text-muted">
                      <th className="px-3 py-2 font-semibold">Course</th>
                      <th className="px-2 py-2 text-center font-semibold">
                        MSE1 (/15)
                      </th>
                      <th className="px-2 py-2 text-center font-semibold">
                        MSE2 (/15)
                      </th>
                      <th className="px-2 py-2 text-center font-semibold">
                        LA (/20)
                      </th>
                      <th className="px-2 py-2 text-center font-semibold">
                        SEE (/50)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {marksForm.map((m) => (
                      <tr key={m.code}>
                        <td className="px-3 py-2">
                          <span className="font-mono font-bold text-primary">
                            {m.code}
                          </span>
                          <p className="text-muted">{m.title}</p>
                        </td>
                        {[
                          { field: "mse1", max: 15 },
                          { field: "mse2", max: 15 },
                          { field: "la", max: 20 },
                          { field: "see", max: 50 },
                        ].map(({ field, max }) => (
                          <td key={field} className="px-2 py-2 text-center">
                            <input
                              type="number"
                              min="0"
                              max={max}
                              value={m[field]}
                              onChange={(e) =>
                                updateMarkField(
                                  m.code,
                                  field,
                                  e.target.value,
                                  max
                                )
                              }
                              className="w-14 rounded border border-line bg-card px-1.5 py-1 text-center text-ink"
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 border-t border-line pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setActiveStudent(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Marks"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    </TeacherLayout>
  );
}
