import TeacherDashboard from "../pages/TeacherDashboard";
import TeacherClasses from "../pages/TeacherClasses";
import TeacherAssignments from "../pages/TeacherAssignments";
import TeacherStudents from "../pages/TeacherStudents";
import TeacherEvents from "../pages/TeacherEvents";
import TeacherAnnouncements from "../pages/TeacherAnnouncements";
import TeacherClubs from "../pages/TeacherClubs";
import TeacherVoiceRequests from "../pages/TeacherVoiceRequests";
import TeacherSettings from "../pages/TeacherSettings";

export const teacherRoutes = [
  { path: "dashboard", element: <TeacherDashboard /> },
  { path: "classes", element: <TeacherClasses /> },
  { path: "assignments", element: <TeacherAssignments /> },
  { path: "students", element: <TeacherStudents /> },
  { path: "events", element: <TeacherEvents /> },
  { path: "announcements", element: <TeacherAnnouncements /> },
  { path: "clubs", element: <TeacherClubs /> },
  { path: "voice-requests", element: <TeacherVoiceRequests /> },
  { path: "settings", element: <TeacherSettings /> },
];
