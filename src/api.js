const API_BASE = '/api';

async function fetchJSON(url, options) {
  try {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data && data.error ? data.error : `Request failed with status ${res.status}`;
      throw new Error(message);
    }
    return data;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error(err.message || 'Network error');
  }
}

export const api = {
  getUsers: () => fetchJSON(`${API_BASE}/users`),
  getUser: (id) => fetchJSON(`${API_BASE}/users/${id}`),
  searchUser: (accountNumber) => fetchJSON(`${API_BASE}/users/search/${encodeURIComponent(accountNumber)}`),
  createUser: (userData) => fetchJSON(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  }),
  transfer: (transferData) => fetchJSON(`${API_BASE}/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(transferData),
  }),
  getHistory: () => fetchJSON(`${API_BASE}/history`),
};

