// Thin fetch wrapper. Auth uses an httpOnly cookie, so we only need credentials: 'include'.
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function request(method, url, body) {
  let res;
  try {
    res = await fetch(`/api${url}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/auth/')) onUnauthorized();
    throw new ApiError(data.error || 'Request failed', res.status, data.details);
  }
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  patch: (url, body) => request('PATCH', url, body),
  delete: (url) => request('DELETE', url),
};

export const authApi = {
  me: () => api.get('/auth/me'),
  login: (b) => api.post('/auth/login', b),
  register: (b) => api.post('/auth/register', b),
  logout: () => api.post('/auth/logout'),
  updateSettings: (b) => api.patch('/auth/settings', b),
  changePassword: (b) => api.post('/auth/password', b),
};

export const dashboardApi = { get: () => api.get('/dashboard') };
export const categoryApi = {
  list: () => api.get('/categories'),
  create: (b) => api.post('/categories', b),
};
export const goalApi = {
  list: (qs = '') => api.get(`/goals${qs}`),
  create: (b) => api.post('/goals', b),
  update: (id, b) => api.patch(`/goals/${id}`, b),
  remove: (id) => api.delete(`/goals/${id}`),
};
export const taskApi = {
  list: (qs = '') => api.get(`/tasks${qs}`),
  create: (b) => api.post('/tasks', b),
  update: (id, b) => api.patch(`/tasks/${id}`, b),
  remove: (id) => api.delete(`/tasks/${id}`),
};
export const noteApi = {
  list: (qs = '') => api.get(`/notes${qs}`),
  create: (b) => api.post('/notes', b),
};
export const notificationApi = {
  list: () => api.get('/notifications'),
  readAll: () => api.post('/notifications/read-all'),
  read: (id) => api.post(`/notifications/${id}/read`),
  dismiss: (id) => api.delete(`/notifications/${id}`),
};
