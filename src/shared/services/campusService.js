import api from "./api";

export const departmentService = {
  getAll: () => api.get("/departments"),
  create: (data) => api.post("/departments", data),
  remove: (id) => api.delete(`/departments/${id}`),
};

export const eventService = {
  getAll: () => api.get("/events"),
  create: (data) => api.post("/events", data),
  remove: (id) => api.delete(`/events/${id}`),
  register: (id) => api.post(`/events/${id}/register`),
};

export const notificationService = {
  getAll: () => api.get("/notifications"),
  create: (data) => api.post("/notifications", data),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
};

export const voiceService = {
  getAll: () => api.get("/voice"),
  getStats: () => api.get("/voice/stats"),
  create: (data) => api.post("/voice", data),
};

export const aiCallingService = {
  createCampaign: (data) => api.post("/ai-calling/campaign", data),
  getCampaigns: () => api.get("/ai-calling/campaigns"),
  getCampaignDetails: (id) => api.get(`/ai-calling/campaigns/${id}`),
  makeTestCall: (data) => api.post("/ai-calling/call", data),
};

export const clubService = {
  getAll: () => api.get("/clubs"),
  create: (data) => api.post("/clubs", data),
  join: (id) => api.post(`/clubs/${id}/join`),
  remove: (id) => api.delete(`/clubs/${id}`),
};

export const assignmentService = {
  getAll: () => api.get("/assignments"),
  create: (data) => api.post("/assignments", data),
  submit: (id, data) => api.post(`/assignments/${id}/submit`, data),
};
