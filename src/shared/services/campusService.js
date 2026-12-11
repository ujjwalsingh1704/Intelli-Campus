import api from "./api";

export const departmentService = {
  getAll: () => api.get("/departments"),
  create: (data) => api.post("/departments", data),
  remove: (id) => api.delete(`/departments/${id}`),
};

export const eventService = {
  getAll: () => api.get("/events"),
  create: (data) =>
    data instanceof FormData
      ? api.post("/events", data, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      : api.post("/events", data),
  parseDocument: (file) => {
    const formData = new FormData();
    formData.append("document", file);
    return api.post("/events/parse-document", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  downloadDocument: (id) =>
    api.get(`/events/${id}/document`, { responseType: "blob" }),
  checkClash: (data) => api.post("/events/check-clash", data),
  remove: (id) => api.delete(`/events/${id}`),
  register: (id) => api.post(`/events/${id}/register`),
  getUnansweredCalls: () => api.get("/events/unanswered-calls"),
  triggerCallsNow: (id) => api.post(`/events/${id}/trigger-calls`),
  updateEngagement: (id, data) => api.patch(`/events/${id}/engagement`, data),
  sendNudge: (data) => api.post("/events/nudge", data),
};

export const analyticsService = {
  getChannelEffectiveness: () => api.get("/admin/analytics/channel-effectiveness"),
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
  sync: (data) => api.post("/ai-calling/sync", data || {}),
};

export const clubService = {
  getAll: () => api.get("/clubs"),
  create: (data) => api.post("/clubs", data),
  addEvent: (id, data) => api.post(`/clubs/${id}/events`, data),
  updateRecruitment: (id, data) => api.patch(`/clubs/${id}/recruitment`, data),
  apply: (id, data) => api.post(`/clubs/${id}/apply`, data),
  updateApplication: (id, appId, status) =>
    api.patch(`/clubs/${id}/applications/${appId}`, { status }),
  join: (id) => api.post(`/clubs/${id}/join`),
  remove: (id) => api.delete(`/clubs/${id}`),
};

export const assignmentService = {
  getAll: () => api.get("/assignments"),
  create: (data) => api.post("/assignments", data),
  submit: (id, data) =>
    data instanceof FormData
      ? api.post(`/assignments/${id}/submit`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      : api.post(`/assignments/${id}/submit`, data),
  getSubmissions: (id) => api.get(`/assignments/${id}/submissions`),
  getSubmissionFile: (id, submissionId) =>
    api.get(`/assignments/${id}/submissions/${submissionId}/file`, {
      responseType: "blob",
    }),
  gradeSubmission: (id, submissionId, data) =>
    api.patch(`/assignments/${id}/submissions/${submissionId}`, data),
};

export const academicsService = {
  getMine: () => api.get("/academics/mine"),
  getForStudent: (studentId) => api.get(`/academics/student/${studentId}`),
  updateForStudent: (studentId, marks) =>
    api.put(`/academics/student/${studentId}`, { marks }),
};

export const timetableService = {
  getAll: () => api.get("/timetables"),
  upload: (formData) =>
    api.post("/timetables", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  downloadDocument: (id) =>
    api.get(`/timetables/${id}/document`, { responseType: "blob" }),
  remove: (id) => api.delete(`/timetables/${id}`),
};
