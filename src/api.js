const BASE = import.meta.env.VITE_API_BASE_URL;

// API token — set on login/init, sent as Bearer header on every request
let _token = null;
export const setApiToken = (token) => { _token = token || null; };

export const getErrorMessage = (err, fallback = "Cannot connect to server. Make sure WAMP is running.") => {
  if (err?.message) {
    if (err.message.includes("Network error")) {
      return "Cannot connect to server. Make sure WAMP is running.";
    }
    if (err.message.includes("Unexpected response")) {
      return "Server error. Check PHP/WAMP logs.";
    }
    return err.message;
  }
  return fallback;
};


async function request(method, path, body = null) {
  const headers = { "Content-Type": "application/json" };
  if (_token) headers["Authorization"] = `Bearer ${_token}`;

  const opts = { method, headers };
  if (body !== null) opts.body = JSON.stringify(body);

  let res;
  try {
    res = await fetch(`${BASE}${path}`, opts);
  } catch (err) {
    throw new Error("Network error: unable to reach the server.");
  }

  // 401 on auth routes = wrong credentials, not an expired session
  const isAuthRoute = path.startsWith("/auth/");
  if (res.status === 401 && !isAuthRoute) {
    setApiToken(null);
    localStorage.removeItem("user");
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Unexpected response (${res.status})`);
  }

  return data;
}

export const api = {
  // Data reset (Doctor only)
  resetData: () => request("POST", "/reset/data"),

  // Master data
  getMasterAll: ()          => request("GET",    "/master"),
  getMaster:    (type)      => request("GET",    `/master?type=${encodeURIComponent(type)}`),
  addMaster:    (data)      => request("POST",   "/master", data),
  deleteMaster: (id)        => request("DELETE", `/master/${id}`),

  // Auth (no token needed — public routes)
  register:       (data) => request("POST", "/auth/register",        data),
  verifyOtp:      (data) => request("POST", "/auth/verify-otp",      data),
  resendOtp:      (data) => request("POST", "/auth/resend-otp",      data),
  login:          (data) => request("POST", "/auth/login",           data),
  forgotPassword: (data) => request("POST", "/auth/forgot-password", data),
  resetPassword:  (data) => request("POST", "/auth/reset-password",  data),

  // Consultation templates
  getTemplates:   (section) => request("GET",    `/templates?section=${encodeURIComponent(section)}`),
  saveTemplate:   (data)    => request("POST",   "/templates", data),
  deleteTemplate: (id)      => request("DELETE", `/templates/${id}`),

  // Patients
  createPatient:  (data)                        => request("POST",   "/patients", data),
  getPatients:    (params = {})                 => {
    const q = new URLSearchParams(params).toString();
    return request("GET", `/patients${q ? `?${q}` : ""}`);
  },
  getPatient:     (id)                          => request("GET",    `/patients/${id}`),
  updatePatient:  (id, data)                    => request("PUT",    `/patients/${id}`, data),
  deletePatient:  (id)                          => request("DELETE", `/patients/${id}`),

  // Consultations
  saveConsultation:   (data)     => request("POST", "/consultations",      data),
  getConsultations:   (patientId) => request("GET",  `/consultations?patient_id=${patientId}`),
  getAllConsultations: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request("GET", `/consultations${q ? `?${q}` : ""}`);
  },
  getConsultation:    (id)        => request("GET",  `/consultations/${id}`),
  updateConsultation: (id, data)  => request("PUT",  `/consultations/${id}`, data),

  // Stats
  getStats: () => request("GET", "/stats"),

  // Profile & password
  updateProfile:  (data)         => request("PUT",  "/auth/profile",        data),
  changePassword: (data)         => request("POST", "/auth/change-password", data),
  uploadAvatar:   (file) => {
    const fd = new FormData();
    fd.append("avatar", file);
    const headers = {};
    if (_token) headers["Authorization"] = `Bearer ${_token}`;
    return fetch(`${BASE}/upload/avatar`, { method: "POST", headers, body: fd })
      .then(r => r.json());
  },
  uploadClinicLogo: (userId, file) => {
    const fd = new FormData();
    fd.append("logo", file);
    if (userId) fd.append("user_id", userId);
    const headers = {};
    if (_token) headers["Authorization"] = `Bearer ${_token}`;
    return fetch(`${BASE}/upload/clinic-logo`, { method: "POST", headers, body: fd })
      .then(r => r.json());
  },

  // Clinic settings
  getClinicSettings:         (userId)       => request("GET", `/clinic/${userId}`),
  saveClinicSettings:        (userId, data) => request("PUT", `/clinic/${userId}`, data),
  getClinicBillingSettings:  (userId)       => request("GET", `/clinic/${userId}/billing`),
  saveClinicBillingSettings: (userId, data) => request("PUT", `/clinic/${userId}/billing`, data),
  getClinicBillTemplate:     (userId)       => request("GET", `/clinic/${userId}/bill-template`),
  saveClinicBillTemplate:    (userId, data) => request("PUT", `/clinic/${userId}/bill-template`, data),
  getClinicConsultTemplate:  (userId)       => request("GET", `/clinic/${userId}/consult-template`),
  saveClinicConsultTemplate: (userId, data) => request("PUT", `/clinic/${userId}/consult-template`, data),

  // Roles
  getRoles:   ()         => request("GET",    "/roles"),
  createRole: (data)     => request("POST",   "/roles", data),
  updateRole: (id, data) => request("PUT",    `/roles/${id}`, data),
  deleteRole: (id)       => request("DELETE", `/roles/${id}`),

  // Billing
  getBilling:    (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request("GET", `/billing${q ? `?${q}` : ""}`);
  },
  createBilling:           (data)     => request("POST",   "/billing", data),
  updateBilling:           (id, data) => request("PUT",    `/billing/${id}`, data),
  deleteBilling:           (id)       => request("DELETE", `/billing/${id}`),
  linkConsultationPatient: (id, pid)  => request("PUT",    `/consultations/${id}/patient`, { patient_id: pid }),

  // Vitals
  saveVitals: (patientId, data) => request("POST", `/patients/${patientId}/vitals`, data),
  getVitals:  (patientId, date) => request("GET",  `/patients/${patientId}/vitals${date ? `?date=${date}` : ""}`),

  // Billing Particulars master
  getParticulars:   ()         => request("GET",    "/particulars"),
  createParticular: (data)     => request("POST",   "/particulars", data),
  updateParticular: (id, data) => request("PUT",    `/particulars/${id}`, data),
  deleteParticular: (id)       => request("DELETE", `/particulars/${id}`),

  // Tax master
  getTaxes:  ()         => request("GET",    "/tax"),
  createTax: (data)     => request("POST",   "/tax", data),
  updateTax: (id, data) => request("PUT",    `/tax/${id}`, data),
  deleteTax: (id)       => request("DELETE", `/tax/${id}`),

  // Follow-ups
  getFollowups:       (filter = "all") => request("GET",    `/followups?filter=${filter}`),
  updateFollowup:     (id, data)       => request("PUT",    `/followups/${id}`, data),
  deleteFollowup:     (id)             => request("DELETE", `/followups/${id}`),
  getFollowupHistory: (id)             => request("GET",    `/followups/${id}/history`),

  // Staff
  getStaff:    ()         => request("GET",    "/staff"),
  addStaff:    (data)     => request("POST",   "/staff", data),
  updateStaff: (id, data) => request("PUT",    `/staff/${id}`, data),
  deleteStaff: (id)       => request("DELETE", `/staff/${id}`),

  // Appointments (booking system)
  getAppointments:    (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request("GET", `/appointments${q ? `?${q}` : ""}`);
  },
  createAppointment:  (data)     => request("POST",   "/appointments", data),
  updateAppointment:  (id, data) => request("PUT",    `/appointments/${id}`, data),
  deleteAppointment:  (id)       => request("DELETE", `/appointments/${id}`),

  // Consultation attachments
  getAttachments:   (cid)        => request("GET",    `/consultations/${cid}/attachments`),
  uploadAttachment: (cid, file)  => {
    const fd = new FormData();
    fd.append("file", file);
    const headers = {};
    if (_token) headers["Authorization"] = `Bearer ${_token}`;
    return fetch(`${BASE}/consultations/${cid}/attachments`, { method: "POST", headers, body: fd })
      .then(r => r.json());
  },
  deleteAttachment: (id)         => request("DELETE", `/consultations/attachments/${id}`),
};
