const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '/api' : 'http://localhost:4000/api');

export async function api(path, options = {}) {
  const token = localStorage.getItem('vibecoding_token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'Something went wrong. Please try again.');
  return payload;
}

export const saveSession = (token, user) => {
  localStorage.setItem('vibecoding_token', token);
  localStorage.setItem('vibecoding_user', JSON.stringify(user));
};
export const getSession = () => {
  try { return JSON.parse(localStorage.getItem('vibecoding_user') || 'null'); } catch { return null; }
};
export const clearSession = () => {
  localStorage.removeItem('vibecoding_token');
  localStorage.removeItem('vibecoding_user');
};
