import axios from "axios";

const apiHost = import.meta.env.VITE_API_HOST;
export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
  || (apiHost ? `https://${apiHost.includes(".") ? apiHost : `${apiHost}.onrender.com`}/api` : "/api");

const api = axios.create({
  baseURL: apiBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ecosort_token");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

export const schemaApi = {
  get: () => api.get("/ui-schema/"),
};

export const authApi = {
  login: (data) => api.post("/auth/login/", data),
  register: (data) => api.post("/auth/register/", data),
  logout: () => api.post("/auth/logout/"),
  profile: () => api.get("/auth/profile/"),
  updateProfile: (data) => api.patch("/auth/profile/", data),
  activity: () => api.get("/auth/activity/"),
  passwordReset: (data) => api.post("/auth/password-reset/", data),
  adminUsers: () => api.get("/auth/admin/users/"),
  adminUpdateUser: (id, data) => api.patch(`/auth/admin/users/${id}/`, data),
};

export const scanApi = {
  list: (params) => api.get("/scans/", { params }),
  get: (id) => api.get(`/scans/${id}/`),
  upload: (formData) => api.post("/scans/", formData),
  correct: (id, category_slug) => api.post(`/scans/${id}/correct/`, { category_slug }),
  feedback: (id, data) => api.post(`/scans/${id}/feedback/`, data),
  remove: (id) => api.delete(`/scans/${id}/`),
};

export const recyclingApi = {
  categories: () => api.get("/recycling/categories/"),
  createCategory: (data) => api.post("/recycling/categories/", data),
  updateCategory: (id, data) => api.patch(`/recycling/categories/${id}/`, data),
  deleteCategory: (id) => api.delete(`/recycling/categories/${id}/`),
  materials: (params) => api.get("/recycling/materials/", { params }),
  rules: (params) => api.get("/recycling/rules/", { params }),
  createRule: (data) => api.post("/recycling/rules/", data),
  deleteRule: (id) => api.delete(`/recycling/rules/${id}/`),
  centers: (params) => api.get("/centers/search/", { params }),
  listCenters: (params) => api.get("/centers/", { params }),
  createCenter: (data) => api.post("/centers/", data),
  deleteCenter: (id) => api.delete(`/centers/${id}/`),
};

export const pickupApi = {
  list: (params) => api.get("/pickups/", { params }),
  get: (id) => api.get(`/pickups/${id}/`),
  create: (data) => api.post("/pickups/", data),
  updateStatus: (id, data) => api.post(`/pickups/${id}/status/`, data),
  cancel: (id, note) => api.post(`/pickups/${id}/cancel/`, { note }),
};

export const reportApi = {
  list: (params) => api.get("/reports/", { params }),
  get: (id) => api.get(`/reports/${id}/`),
  create: (formData) => api.post("/reports/", formData),
  map: (params) => api.get("/reports/map/", { params }),
  assign: (id, assigned_admin) => api.post(`/reports/${id}/assign/`, { assigned_admin }),
  updateStatus: (id, data) => api.post(`/reports/${id}/status/`, data),
};

export const marketApi = {
  list: (params) => api.get("/material-offers/", { params }),
  get: (id) => api.get(`/material-offers/${id}/`),
  create: (formData) => api.post("/material-offers/", formData),
  update: (id, data) => api.patch(`/material-offers/${id}/`, data),
  interests: (id) => api.get(`/material-offers/${id}/interest/`),
  expressInterest: (id, data) => api.post(`/material-offers/${id}/interest/`, data),
};

export const assistantApi = {
  chat: (data) => api.post("/assistant/chat/", data),
  history: () => api.get("/assistant/history/"),
};

export const analyticsApi = {
  overview: (params) => api.get("/analytics/overview/", { params }),
  categories: (params) => api.get("/analytics/categories/", { params }),
  activity: (params) => api.get("/analytics/activity/", { params }),
  municipalOverview: (params) => api.get("/municipal/overview/", { params }),
  municipalReports: (params) => api.get("/municipal/reports/", { params }),
  dismissInsight: (insight_key, reason = "") => api.post("/municipal/insights/dismiss/", { insight_key, reason }),
  exportCsv: (dataset) => api.get("/municipal/export/", { params: { dataset }, responseType: "blob" }),
};

export const challengeApi = {
  list: () => api.get("/challenges/"),
  join: (id) => api.post(`/challenges/${id}/join/`),
  progress: (id, increment = 1) => api.post(`/challenges/${id}/progress/`, { increment }),
};

export const feedbackApi = {
  list: (params) => api.get("/feedback/", { params }),
  create: (data) => api.post("/feedback/", data),
  moderate: (id, data) => api.post(`/feedback/${id}/moderate/`, data),
  notifications: () => api.get("/notifications/"),
  markRead: (id) => api.post(`/notifications/${id}/read/`),
  readAll: () => api.post("/notifications/read-all/"),
};

export default api;
