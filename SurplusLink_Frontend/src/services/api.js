const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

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

async function liveFetch(path, options = {}, token = null) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Cannot reach SurplusLink Backend (http://localhost:5000). Please make sure SurplusLink_Backend is running (npm start).',
      0
    );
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

// Live API surface matching all 24 SurplusLink_Backend endpoints
export const api = {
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

  async getResources(token) {
    return liveFetch('/resources', { method: 'GET' }, token);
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

  async deleteResource(id, token) {
    return liveFetch(`/resources/${id}`, { method: 'DELETE' }, token);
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

  async deleteRequest(id, token) {
    return liveFetch(`/requests/${id}`, { method: 'DELETE' }, token);
  },

  async verifyUser(id, isVerified, token) {
    return liveFetch(`/admin/users/${id}/verify`, { method: 'PATCH', body: JSON.stringify({ isVerified }) }, token);
  },

  async setUserActive(id, isActive, token) {
    return liveFetch(`/admin/users/${id}/active`, { method: 'PATCH', body: JSON.stringify({ isActive }) }, token);
  },

  async verifyResource(id, verificationStatus, token) {
    return liveFetch(`/admin/resources/${id}/verify`, { method: 'PATCH', body: JSON.stringify({ verificationStatus }) }, token);
  },

  async assignVolunteer(requestId, volunteerId, token) {
    return liveFetch(`/admin/requests/${requestId}/assign/${volunteerId}`, { method: 'PATCH' }, token);
  },

  async getReports(token) {
    return liveFetch('/admin/reports', { method: 'GET' }, token);
  },

  async updateReport(id, status, token) {
    return liveFetch(`/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
  },

  async createReport(payload, token) {
    return liveFetch('/reports', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  async markPickup(requestId, token) {
    return liveFetch(`/volunteer/requests/${requestId}/pickup`, { method: 'PATCH' }, token);
  },

  async markDelivery(requestId, token) {
    return liveFetch(`/volunteer/requests/${requestId}/delivery`, { method: 'PATCH' }, token);
  },
};
