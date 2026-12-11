import api from "../../../shared/services/api";

export const studentService = {
  getDashboard: () => api.get("/student/dashboard"),
  getCourses: () => api.get("/courses"),
  toggleCourseEnrollment: (courseId) => api.post(`/courses/${courseId}/enroll`),
  getMyAttendance: () => api.get("/attendance/mine"),
};
