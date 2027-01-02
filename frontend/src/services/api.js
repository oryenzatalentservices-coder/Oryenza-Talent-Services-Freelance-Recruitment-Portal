/**
 * Oryenza Frontend API Service Layer
 * Interacts with the backend Express server at /api (proxied in dev to http://localhost:5000)
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

function getAuthHeaders(endpoint = '', isFormData = false) {
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  const isAdminRoute = String(endpoint).startsWith('/admin');
  const token = isAdminRoute
    ? (localStorage.getItem('oryenza_admin_token') || localStorage.getItem('oryenza_auth_token'))
    : localStorage.getItem('oryenza_auth_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const csrf = sessionStorage.getItem('oryenza_csrf_token');
  if (csrf) {
    headers['X-CSRF-Token'] = csrf;
  }
  return headers;
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...getAuthHeaders(endpoint, options.body instanceof FormData),
        ...(options.headers || {})
      }
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `HTTP error! Status: ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (error) {
    console.warn(`API call failed for ${endpoint}:`, error.message);
    throw error;
  }
}

export const api = {
  // Auth
  login: async (email, password, role) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role })
    });
    if (data.token && data.user) {
      if (data.user.role === 'admin') {
        // Store admin session separately so Partner Portal & Super Admin can run side-by-side without token collisions
        localStorage.setItem('oryenza_admin_token', data.token);
        localStorage.setItem('oryenza_admin_user', JSON.stringify(data.user));
      } else {
        localStorage.setItem('oryenza_auth_token', data.token);
      }
    }
    return data;
  },

  getMe: () => request('/auth/me'),

  adminGetMe: () => request('/auth/me', {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('oryenza_admin_token') || localStorage.getItem('oryenza_auth_token') || ''}`
    }
  }),

  updateProfile: (profileData) => request('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(profileData)
  }),

  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('avatar', file);
    return request('/auth/avatar', {
      method: 'POST',
      body: form
    });
  },

  uploadCover: (file) => {
    const form = new FormData();
    form.append('cover', file);
    return request('/auth/cover', {
      method: 'POST',
      body: form
    });
  },

  updateBank: (bankDetails) => request('/auth/bank', {
    method: 'PUT',
    body: JSON.stringify({ bankDetails })
  }),

  toggle2FA: () => request('/auth/toggle-2fa', { method: 'POST' }),

  changeEmail: (newEmail, currentPassword) => request('/auth/change-email', {
    method: 'PUT',
    body: JSON.stringify({ newEmail, currentPassword })
  }),

  requestChangeEmailOtp: (newEmail, currentPassword) => request('/auth/change-email/request-otp', {
    method: 'POST',
    body: JSON.stringify({ newEmail, currentPassword })
  }),

  verifyChangeEmailOtp: (otp) => request('/auth/change-email/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ otp })
  }),

  requestForgotPasswordOtp: (email) => request('/auth/forgot-password/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email })
  }),

  verifyForgotPasswordOtp: (email, otp, newPassword) => request('/auth/forgot-password/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword })
  }),

  changePassword: (currentPassword, newPassword) => request('/auth/change-password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword })
  }),

  requestPasswordReset: () => request('/auth/forgot-password', { method: 'POST' }),

  deleteAccount: (currentPassword, confirmation) => request('/auth/account', {
    method: 'DELETE',
    body: JSON.stringify({ currentPassword, confirmation })
  }),

  // Jobs
  getJobs: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/jobs${query ? `?${query}` : ''}`);
  },

  getJob: (id) => request(`/jobs/${id}`),

  createJob: (jobData) => request('/jobs', {
    method: 'POST',
    body: JSON.stringify(jobData)
  }),

  // Applications
  getApplications: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/applications${query ? `?${query}` : ''}`);
  },

  checkDuplicateApplication: (payload) => request('/applications/check-duplicate', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  submitCandidate: (candidateData) => {
    // Supports multipart/form-data if resumeFile is present
    if (candidateData.resumeFile instanceof File) {
      const form = new FormData();
      Object.keys(candidateData).forEach(k => {
        const val = candidateData[k];
        if (val === undefined || val === null) return;
        if (k === 'resumeFile') {
          form.append('resume', val);
        } else if (typeof val === 'object') {
          form.append(k, JSON.stringify(val));
        } else {
          form.append(k, val);
        }
      });
      return request('/applications', {
        method: 'POST',
        body: form
      });
    }

    return request('/applications', {
      method: 'POST',
      body: JSON.stringify(candidateData)
    });
  },

  updateApplicationStage: (id, stage, round) => request(`/applications/${id}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ stage, round })
  }),

  reviewAgainApplication: (id, formData) => request(`/applications/${id}/review-again`, {
    method: 'POST',
    body: formData
  }),

  // Leads
  getLeads: () => request('/leads'),

  createLead: (leadData) => request('/leads', {
    method: 'POST',
    body: JSON.stringify(leadData)
  }),

  // Money & Wallet
  getMoneySummary: () => request('/money/summary'),

  requestPayout: (amount) => request('/money/payout', {
    method: 'POST',
    body: JSON.stringify({ amount })
  }),

  // Admin Console API Methods (Super Admin PRD v1.0)
  adminGetStats: (range = 'all') => request(`/admin/stats?range=${encodeURIComponent(range)}`),

  adminGlobalSearch: (q) => request(`/admin/search?q=${encodeURIComponent(q)}`),

  adminGetUsers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/users${query ? `?${query}` : ''}`);
  },

  adminGetPartnerDetail: (id) => request(`/admin/users/${id}`),

  adminCreateUser: (userData) => request('/admin/users', {
    method: 'POST',
    body: JSON.stringify(userData)
  }),

  adminUpdateUser: (id, updates) => request(`/admin/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates)
  }),

  adminUpdatePartnerStatus: (id, payload) => request(`/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  }),

  adminResetPartnerPassword: (id, newPassword, reason = '') => request(`/admin/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword, reason })
  }),

  adminDeleteUser: (id, reason = '') => request(`/admin/users/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason })
  }),

  adminGetJobs: () => request('/admin/jobs'),

  adminCreateJob: (jobData) => request('/admin/jobs', {
    method: 'POST',
    body: JSON.stringify(jobData)
  }),

  adminDuplicateJob: (id) => request(`/admin/jobs/${id}/duplicate`, { method: 'POST' }),

  adminUpdateJob: (id, updates) => request(`/admin/jobs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates)
  }),

  adminDeleteJob: (id, reason = '') => request(`/admin/jobs/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason })
  }),

  adminGetApplications: () => request('/admin/applications'),

  adminUpdateApplicationStatus: (id, status, notes, origin = 'Admin-entered') => request(`/admin/applications/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, notes, origin })
  }),

  adminGetLedger: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/ledger${query ? `?${query}` : ''}`);
  },

  adminCreateLedgerEntry: (payload) => request('/admin/ledger', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  adminUpdateLedgerStatus: (id, status, reason = '') => request(`/admin/ledger/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reason })
  }),

  adminRecordLedgerPayment: (id, payload) => request(`/admin/ledger/${id}/payment`, {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  adminAdjustLedgerEntry: (id, amount, reason) => request(`/admin/ledger/${id}/adjust`, {
    method: 'POST',
    body: JSON.stringify({ amount, reason })
  }),

  adminGetRewards: () => request('/admin/rewards'),

  adminCreateReward: (payload) => request('/admin/rewards', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  adminUpdateReward: (id, payload) => request(`/admin/rewards/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  }),

  adminGetLeads: () => request('/admin/leads'),

  adminUpdateLeadStatus: (id, status, potentialCommission, notes, nextFollowUpDate = '') => request(`/admin/leads/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, potentialCommission, notes, nextFollowUpDate })
  }),

  adminGetTickets: () => request('/admin/tickets'),

  adminCreateTicket: (payload) => request('/admin/tickets', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  adminReplyTicket: (id, text, internalOnly = false) => request(`/admin/tickets/${id}/reply`, {
    method: 'POST',
    body: JSON.stringify({ text, internalOnly })
  }),

  adminUpdateTicket: (id, payload) => request(`/admin/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  }),

  adminGetNotifications: () => request('/admin/notifications'),

  adminCreateNotification: (payload) => request('/admin/notifications', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  adminUpdateNotification: (id, payload) => request(`/admin/notifications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  }),

  adminGetReport: (type, range = 'all') => request(`/admin/reports/${type}?range=${encodeURIComponent(range)}`),

  adminGetSettings: () => request('/admin/settings'),

  adminSaveSettings: (group, values, reason = '') => request('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify({ group, values, reason })
  }),

  adminGetActivityLogs: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/activity-logs${query ? `?${query}` : ''}`);
  },

  adminGetTransactions: () => request('/admin/transactions'),

  adminApprovePayout: (id) => request(`/admin/payouts/${id}/approve`, {
    method: 'POST'
  }),

  // Candidates (Public Form + Employee View + Admin Management)
  getCandidates: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/candidates${query ? `?${query}` : ''}`);
  },

  submitPublicCandidate: (formData) => request('/candidates/public', {
    method: 'POST',
    body: formData
  }),

  parseCv: (formData) => request('/candidates/parse-cv', {
    method: 'POST',
    body: formData
  }),

  updateCandidate: (id, data) => request(`/candidates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  adminGetCandidates: () => request('/admin/candidates'),

  adminCreateCandidate: (formData) => request('/admin/candidates', {
    method: 'POST',
    body: formData
  }),

  adminUpdateCandidate: (id, data) => request(`/admin/candidates/${id}`, {
    method: 'PUT',
    body: data instanceof FormData ? data : JSON.stringify(data)
  }),

  adminUpdateCandidateStatus: (id, status, reason = '') => request(`/admin/candidates/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reason })
  }),

  adminResolveDuplicate: (payload) => request('/admin/candidates/resolve-duplicate', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  adminDeleteCandidate: (id, reason = '') => request(`/admin/candidates/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason })
  })
};
