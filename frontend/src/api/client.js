const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

export function getAuthToken() {
  return localStorage.getItem("acme_auth_token") || "";
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem("acme_auth_token", token);
  } else {
    localStorage.removeItem("acme_auth_token");
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.errors?.join(", ") || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request("/api/v1/auth/me"),
  getMeta: () => request("/api/v1/meta"),
  getAnalyticsOverview: () => request("/api/v1/analytics/overview"),
  getEmployees: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
    ).toString();
    return request(`/api/v1/employees${qs ? `?${qs}` : ""}`);
  },
  getEmployee: (id) => request(`/api/v1/employees/${id}`),
  getPayslip: (id, month = "") =>
    request(`/api/v1/employees/${id}/payslip${month ? `?month=${month}` : ""}`),
  getTickets: (status = "") =>
    request(`/api/v1/tickets${status ? `?status=${status}` : ""}`),
  createTicket: (payload) =>
    request("/api/v1/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  replyTicket: (id, hr_reply) =>
    request(`/api/v1/tickets/${id}/reply`, {
      method: "POST",
      body: JSON.stringify({ hr_reply }),
    }),
  simulateAdjustment: (id, payload) =>
    request(`/api/v1/employees/${id}/simulate_adjustment`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  adjustSalary: (id, payload) =>
    request(`/api/v1/employees/${id}/adjust_salary`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getBands: (country_id) =>
    request(`/api/v1/compensation_bands${country_id ? `?country_id=${country_id}` : ""}`),
  updateBand: (id, payload) =>
    request(`/api/v1/compensation_bands/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ compensation_band: payload }),
    }),
  getRevisions: () => request("/api/v1/revisions"),
  getKnowledge: (q = "", category = "") => {
    const qs = new URLSearchParams(
      Object.entries({ q, category }).filter(([, v]) => v !== "")
    ).toString();
    return request(`/api/v1/knowledge${qs ? `?${qs}` : ""}`);
  },
  askAi: (payload) =>
    request("/api/v1/ai/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
