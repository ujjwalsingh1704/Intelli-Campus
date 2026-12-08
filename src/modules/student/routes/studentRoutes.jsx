import StudentDashboard from "../pages/StudentDashboard";
import StudentEvents from "../pages/StudentEvents";
import StudentAssignments from "../pages/StudentAssignments";
import StudentReminders from "../pages/StudentReminders";
import StudentClubs from "../pages/StudentClubs";
import StudentNotifications from "../pages/StudentNotifications";
import StudentSettings from "../pages/StudentSettings";
import StudentCourses from "../pages/StudentCourses";
import StudentCourseDetail from "../pages/StudentCourseDetail";
import StudentAttendance from "../pages/StudentAttendance";

export const studentRoutes = [
  { path: "dashboard", element: <StudentDashboard /> },
  { path: "courses", element: <StudentCourses /> },
  { path: "courses/:courseId", element: <StudentCourseDetail /> },
  { path: "attendance", element: <StudentAttendance /> },
  { path: "events", element: <StudentEvents /> },
  { path: "assignments", element: <StudentAssignments /> },
  { path: "reminders", element: <StudentReminders /> },
  { path: "clubs", element: <StudentClubs /> },
  { path: "notifications", element: <StudentNotifications /> },
  { path: "settings", element: <StudentSettings /> },
];
