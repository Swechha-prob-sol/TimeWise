// Thin fetch wrapper. Auth uses an httpOnly cookie, so we only need credentials: 'include'.
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

let mutationListeners = {
  onStart: () => {},
  onSuccess: () => {},
  onError: () => {},
};

export const setMutationListener = (listeners) => {
  mutationListeners = { ...mutationListeners, ...listeners };
};

async function request(method, url, body) {
  const isMutation = method !== 'GET' && !url.startsWith('/auth/');
  if (isMutation) mutationListeners.onStart();

  let res;
  try {
    res = await fetch(`/api${url}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new ApiError('Cannot reach the server. Check your connection and try again.', 0);
    if (isMutation) mutationListeners.onError(err, () => request(method, url, body));
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/auth/')) onUnauthorized();
    const err = new ApiError(data.error || 'Request failed', res.status, data.details);
    if (isMutation) mutationListeners.onError(err, () => request(method, url, body));
    throw err;
  }
  if (isMutation) mutationListeners.onSuccess();
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  patch: (url, body) => request('PATCH', url, body),
  delete: (url, body) => request('DELETE', url, body),
};

export const authApi = {
  me: () => api.get('/auth/me'),
  login: (b) => api.post('/auth/login', b),
  register: (b) => api.post('/auth/register', b),
  logout: () => api.post('/auth/logout'),
  updateSettings: (b) => api.patch('/auth/settings', b),
  changePassword: (b) => api.post('/auth/password', b),
};

export const dashboardApi = {
  get: () => api.get('/dashboard'),
};

export const analyticsApi = {
  get: () => api.get('/analytics'),
};

export const categoryApi = {
  list: () => api.get('/categories'),
  create: (b) => api.post('/categories', b),
  update: (id, b) => api.patch(`/categories/${id}`, b),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const goalApi = {
  list: (qs = '') => api.get(`/goals${qs}`),
  get: (id) => api.get(`/goals/${id}`),
  create: (b) => api.post('/goals', b),
  update: (id, b) => api.patch(`/goals/${id}`, b),
  remove: (id) => api.delete(`/goals/${id}`),
  bulkRemove: (ids) => api.delete('/goals/bulk', { ids }),
  removeAll: (status) => api.delete(`/goals/all${status ? `?status=${status}` : ''}`),
  duplicate: (id) => api.post(`/goals/${id}/duplicate`),
};

export const milestoneApi = {
  listAll: () => api.get('/milestones'),
  listByGoal: (goalId) => api.get(`/goals/${goalId}/milestones`),
  create: (b) => api.post('/milestones', b),
  update: (id, b) => api.patch(`/milestones/${id}`, b),
  remove: (id) => api.delete(`/milestones/${id}`),
};

export const taskApi = {
  list: (qs = '') => api.get(`/tasks${qs}`),
  get: (id) => api.get(`/tasks/${id}`),
  create: (b) => api.post('/tasks', b),
  update: (id, b) => api.patch(`/tasks/${id}`, b),
  remove: (id) => api.delete(`/tasks/${id}`),
};

export const calendarApi = {
  feed: (qs = '') => api.get(`/calendar/feed${qs}`),
  reschedule: (b) => api.post('/calendar/reschedule', b),
};

export const eventApi = {
  list: (qs = '') => api.get(`/events${qs}`),
  create: (b) => api.post('/events', b),
  update: (id, b) => api.patch(`/events/${id}`, b),
  remove: (id) => api.delete(`/events/${id}`),
};

export const reminderApi = {
  list: (qs = '') => api.get(`/reminders${qs}`),
  create: (b) => api.post('/reminders', b),
  remove: (id) => api.delete(`/reminders/${id}`),
};

export const noteApi = {
  list: (qs = '') => api.get(`/notes${qs}`),
  create: (b) => api.post('/notes', b),
  update: (id, b) => api.patch(`/notes/${id}`, b),
  remove: (id) => api.delete(`/notes/${id}`),
};

export const notificationApi = {
  list: () => api.get('/notifications'),
  readAll: () => api.post('/notifications/read-all'),
  read: (id) => api.post(`/notifications/${id}/read`),
  snooze: (id, minutes) => api.post(`/notifications/${id}/snooze`, { minutes }),
  dismiss: (id) => api.delete(`/notifications/${id}`),
};

export const exportApi = {
  get: () => api.get('/export'),
};

export const smartAddApi = {
  parse: (text) => api.post('/smart-add/parse', { text }),
  confirm: (payload) => api.post('/smart-add/confirm', payload),
};

export const aiToolsApi = {
  listTools: () => api.get('/ai-tools'),
  createTool: (b) => api.post('/ai-tools', b),
  getTool: (id) => api.get(`/ai-tools/${id}`),
  updateTool: (id, b) => api.patch(`/ai-tools/${id}`, b),
  deleteTool: (id) => api.delete(`/ai-tools/${id}`),
  listAccounts: (qs = '') => api.get(`/ai-accounts${qs}`),
  createAccount: (b) => api.post('/ai-accounts', b),
  updateAccount: (id, b) => api.patch(`/ai-accounts/${id}`, b),
  deleteAccount: (id) => api.delete(`/ai-accounts/${id}`),
  updateQuotaRefresh: (b) => api.post('/ai-accounts/quota-refresh', b),
  getTelemetry: () => api.get('/ai-tools/telemetry'),
  getSidebarPreferences: () => api.get('/ai-tools/sidebar-preferences'),
  updateSidebarPreferences: (b) => api.patch ? api.post('/ai-tools/sidebar-preferences', b) : api.put('/ai-tools/sidebar-preferences', b),
  saveSidebarPreferences: (b) => request('PUT', '/ai-tools/sidebar-preferences', b),
};
