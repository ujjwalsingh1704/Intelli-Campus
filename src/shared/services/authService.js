import api from "./api";

export const authService = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  forgotPassword: (email, role) =>
    api.post("/auth/forgot-password", { email, role }),
  me: () => api.get("/auth/me"),
  updateMe: (data) => api.patch("/auth/me", data),
  changePassword: (data) => api.patch("/auth/password", data),
};
