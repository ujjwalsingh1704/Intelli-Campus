import api from "../../../shared/services/api";

export const adminService = {
  getDashboard: () => api.get("/admin/dashboard"),
  getUsers: (role) => api.get("/admin/users", { params: { role } }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  createUser: (data) => api.post("/admin/users", data),
  updateUserStatus: (id, isActive) =>
    api.patch(`/admin/users/${id}/status`, { isActive }),
  getAnalytics: () => api.get("/admin/analytics"),
};
