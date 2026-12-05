// Single source of truth for the backend origin.
// Vite injects VITE_API_BASE at build time; the local default keeps the
// development workflow unchanged.
const rawBase = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

export const API = rawBase.replace(/\/$/, '');

export function apiUrl(path) {
  return `${API}${path.startsWith('/') ? path : `/${path}`}`;
}
