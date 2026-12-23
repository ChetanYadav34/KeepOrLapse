// The only file that talks to the backend.

export class ApiError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields; // e.g. { name: 'Tool name is required' }
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  // The body may not be JSON, for example when the API is down behind the proxy.
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(
      data?.error?.message ?? 'The server is not responding. Is the API running?',
      data?.error?.fields,
    );
  }
  return data;
}

export const getDashboard = () => request('/dashboard');
export const listSubscriptions = (queryString) => request(`/subscriptions?${queryString}`);
export const getSubscription = (id) => request(`/subscriptions/${id}`);
export const createSubscription = (values) => request('/subscriptions', { method: 'POST', body: values });
export const updateSubscription = (id, values) =>
  request(`/subscriptions/${id}`, { method: 'PATCH', body: values });
export const decide = (id, decision, reason) =>
  request(`/subscriptions/${id}/decision`, { method: 'PATCH', body: { decision, reason } });
export const renewSubscription = (id) => request(`/subscriptions/${id}/renew`, { method: 'POST' });
export const endSubscription = (id) => request(`/subscriptions/${id}/end`, { method: 'POST' });
export const deleteSubscription = (id) => request(`/subscriptions/${id}`, { method: 'DELETE' });
