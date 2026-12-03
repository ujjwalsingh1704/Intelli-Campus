import { useEffect, useState } from "react";
import { TeacherLayout } from "../layouts/TeacherLayout";
import { PageHeader } from "../../../shared/components/PageHeader";
import { DataTable } from "../../../shared/components/DataTable";
import { teacherService } from "../services/teacherService";

export default function TeacherStudents() {
  const [students, setStudents] = useState([]);

  useEffect(() => {
    teacherService
      .getStudents()
      .then(({ data }) => setStudents(data))
      .catch(() => {});
  }, []);

  return (
    <TeacherLayout title="Students">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Students"
          description="Roster for your department courses"
        />
        <DataTable
          data={students}
          columns={[
            { key: "name", header: "Name" },
            { key: "email", header: "Email" },
            { key: "studentId", header: "Student ID" },
            { key: "year", header: "Year" },
          ]}
          emptyMessage="No students in your department yet"
        />
      </div>
    </TeacherLayout>
  );
}
