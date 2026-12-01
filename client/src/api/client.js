// All HTTP calls to the SplitLite backend live here. See docs/api-contract.md.
export const API_BASE = 'http://localhost:3001';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Please try again.');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.message) || 'Something went wrong. Please try again.';
    throw new ApiError(res.status, message);
  }
  return data;
}

// Auth (public, except getMe)
export const signup = (email, password) =>
  request('/auth/signup', { method: 'POST', body: { email, password } });

export const login = (email, password) =>
  request('/auth/login', { method: 'POST', body: { email, password } });

export const getMe = (token) => request('/auth/me', { token });

// Groups (protected)
export const listGroups = (token) => request('/groups', { token });

export const createGroup = (token, name) =>
  request('/groups', { method: 'POST', body: { name }, token });

export const getGroup = (token, id) => request(`/groups/${id}`, { token });

export const addMember = (token, groupId, name) =>
  request(`/groups/${groupId}/members`, { method: 'POST', body: { name }, token });

// split_type and shares are optional; omitted means an equal split.
export const addExpense = (token, groupId, { description, amount_cents, paid_by_member_id, split_type, shares }) =>
  request(`/groups/${groupId}/expenses`, {
    method: 'POST',
    body: { description, amount_cents, paid_by_member_id, split_type, shares },
    token,
  });
