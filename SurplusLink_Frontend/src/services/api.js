const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE = RAW_API_BASE || '/api';

// Clear any leftover demo storage keys from earlier builds
try {
  localStorage.removeItem('surpluslink_demo_mode');
  localStorage.removeItem('surpluslink_demo_db_v1');
} catch {
  // ignore storage errors
}

export function decodeJwtPayload(token) {
  try {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = JSON.parse(atob(padded));
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const TRANSIENT_STATUSES = new Set([502, 503, 504]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function liveFetch(path, options = {}, token = null, isFormData = false) {
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      });
      if (TRANSIENT_STATUSES.has(res.status) && attempt < maxAttempts) {
        await sleep(2500);
        continue;
      }
      break;
    } catch {
      if (attempt < maxAttempts) {
        await sleep(2500);
        continue;
      }
      throw new ApiError(
        'Cannot reach SurplusLink server. The server may be waking up—please wait a few seconds and try again.',
        0
      );
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && data.message) ||
      (typeof data === 'string' && data) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return data;
}

export const api = {
  // Auth & Password Reset
  async register(payload) {
    return liveFetch('/users/register', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        email: String(payload.email || '').trim().toLowerCase(),
        phone: String(payload.phone || '').trim(),
      }),
    });
  },

  async login(payload) {
    return liveFetch('/users/login', {
      method: 'POST',
      body: JSON.stringify({
        email: String(payload.email || '').trim().toLowerCase(),
        password: payload.password || '',
      }),
    });
  },

  async forgotPassword(email) {
    return liveFetch('/users/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: String(email || '').trim().toLowerCase() }),
    });
  },

  async resetPassword(token, newPassword) {
    return liveFetch('/users/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },

  // Profile Management
  async getProfile(token) {
    return liveFetch('/users/me', { method: 'GET' }, token);
  },

  async updateProfile(payload, token) {
    return liveFetch('/users/me', { method: 'PATCH', body: JSON.stringify(payload) }, token);
  },

  async uploadProfileImage(file, token) {
    const form = new FormData();
    form.append('image', file);
    return liveFetch('/users/profile/image', { method: 'PATCH', body: form }, token, true);
  },

  async changePassword(currentPassword, newPassword, token) {
    return liveFetch(
      '/users/change-password',
      { method: 'PATCH', body: JSON.stringify({ currentPassword, newPassword }) },
      token
    );
  },

  // Resources
  async getResources(token, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return liveFetch(`/resources${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },

  async addResource(payload, token) {
    return liveFetch('/resources', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  async getDonorResources(donorId, token) {
    return liveFetch(`/resources/donor/${donorId}`, { method: 'GET' }, token);
  },

  async getResourceById(id, token) {
    return liveFetch(`/resources/${id}`, { method: 'GET' }, token);
  },

  async updateResource(id, payload, token) {
    return liveFetch(`/resources/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
  },

  async uploadResourceImage(id, file, token) {
    const form = new FormData();
    form.append('image', file);
    return liveFetch(`/resources/${id}/image`, { method: 'PATCH', body: form }, token, true);
  },

  async deactivateResource(id, token) {
    return liveFetch(`/resources/${id}/deactivate`, { method: 'PATCH' }, token);
  },

  async deleteResource(id, token) {
    return liveFetch(`/resources/${id}`, { method: 'DELETE' }, token);
  },

  // Requests & Donor Matching
  async matchDonors(payload, token) {
    return liveFetch('/requests/match', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  async createRequest(payload, token) {
    return liveFetch('/requests', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  async getDonorRequests(donorId, token) {
    return liveFetch(`/requests/donor/${donorId}`, { method: 'GET' }, token);
  },

  async getReceiverRequests(receiverId, token) {
    return liveFetch(`/requests/receiver/${receiverId}`, { method: 'GET' }, token);
  },

  async getVolunteerRequests(volunteerId, token) {
    return liveFetch(`/requests/volunteer/${volunteerId}`, { method: 'GET' }, token);
  },

  async getRequestById(id, token) {
    return liveFetch(`/requests/${id}`, { method: 'GET' }, token);
  },

  async updateRequestStatus(id, status, token) {
    return liveFetch(`/requests/${id}/${status}`, { method: 'PATCH' }, token);
  },

  async cancelRequest(id, token) {
    return liveFetch(`/requests/${id}/cancel`, { method: 'PATCH' }, token);
  },

  async deleteRequest(id, token) {
    return liveFetch(`/requests/${id}`, { method: 'DELETE' }, token);
  },

  async getRequestTracking(id, token) {
    return liveFetch(`/requests/${id}/tracking`, { method: 'GET' }, token);
  },

  // Admin
  async getUsers(token, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return liveFetch(`/admin/users${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },

  async getUserById(id, token) {
    return liveFetch(`/admin/users/${id}`, { method: 'GET' }, token);
  },

  async verifyUser(id, isVerified, token) {
    return liveFetch(`/admin/users/${id}/verify`, { method: 'PATCH', body: JSON.stringify({ isVerified }) }, token);
  },

  async setUserActive(id, isActive, token) {
    return liveFetch(`/admin/users/${id}/active`, { method: 'PATCH', body: JSON.stringify({ isActive }) }, token);
  },

  async adminUpdateVolunteerAvailability(id, payload, token) {
    return liveFetch(`/admin/users/${id}/availability`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
  },

  async verifyResource(id, verificationStatus, token) {
    return liveFetch(`/admin/resources/${id}/verify`, { method: 'PATCH', body: JSON.stringify({ verificationStatus }) }, token);
  },

  async assignVolunteer(requestId, volunteerId, token, reason = '') {
    return liveFetch(
      `/admin/requests/${requestId}/assign/${volunteerId}`,
      { method: 'PATCH', body: JSON.stringify({ reason }) },
      token
    );
  },

  async getReports(token, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return liveFetch(`/admin/reports${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },

  async updateReport(id, status, token, resolutionNotes = '') {
    return liveFetch(
      `/admin/reports/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status, resolutionNotes }) },
      token
    );
  },

  async getAuditLogs(token, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return liveFetch(`/admin/audit-logs${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },

  // Reports (Receiver)
  async createReport(payload, token) {
    return liveFetch('/reports', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  // Volunteer
  async updateVolunteerAvailability(isAvailable, token) {
    return liveFetch('/volunteer/availability', { method: 'PATCH', body: JSON.stringify({ isAvailable }) }, token);
  },

  async markPickup(requestId, token) {
    return liveFetch(`/volunteer/requests/${requestId}/pickup`, { method: 'PATCH' }, token);
  },

  async markDelivery(requestId, token) {
    return liveFetch(`/volunteer/requests/${requestId}/delivery`, { method: 'PATCH' }, token);
  },

  async updateVolunteerLocation(requestId, latitude, longitude, token) {
    return liveFetch(
      `/volunteer/requests/${requestId}/location`,
      { method: 'PATCH', body: JSON.stringify({ latitude, longitude }) },
      token
    );
  },

  // Notifications
  async getNotifications(token, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return liveFetch(`/notifications${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },

  async markNotificationRead(id, token) {
    return liveFetch(`/notifications/${id}/read`, { method: 'PATCH' }, token);
  },

  async markAllNotificationsRead(token) {
    return liveFetch('/notifications/read-all', { method: 'PATCH' }, token);
  },

  // Analytics & Impact (Real MongoDB Aggregates)
  async getPublicImpact() {
    return liveFetch('/analytics/impact', { method: 'GET' });
  },

  async getAdminAnalytics(token, query = {}) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return liveFetch(`/admin/analytics${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
  },
};
