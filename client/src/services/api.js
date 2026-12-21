import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const TOKEN_KEY = 'career_roadmap_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT bearer token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors cleanly
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server. Please check that the backend is running.');

    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }

    const enhanced = new Error(message);
    enhanced.status = status;
    enhanced.data = error.response?.data;
    return Promise.reject(enhanced);
  }
);

/**
 * Authenticated PDF download helper using Axios blob response.
 */
export async function downloadRoadmapPdfFile(roadmapId, fallbackTitle = 'career-roadmap') {
  const response = await api.get(`/roadmaps/${roadmapId}/pdf`, {
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const safeName =
    match?.[1] ||
    `${String(fallbackTitle)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'career-roadmap'}.pdf`;

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', safeName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default api;
