import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise = null;

function getTokenExpiryMs(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json);
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = sessionStorage.getItem('arihant_refresh_token');
  if (!refreshToken) {
    sessionStorage.removeItem('arihant_access_token');
    throw new Error('No refresh token available');
  }

  refreshPromise = axios
    .post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
    .then((res) => {
      const { accessToken, refreshToken: nextRefresh } = res.data.data;
      sessionStorage.setItem('arihant_access_token', accessToken);
      sessionStorage.setItem('arihant_refresh_token', nextRefresh);
      return accessToken;
    })
    .catch((err) => {
      sessionStorage.removeItem('arihant_access_token');
      sessionStorage.removeItem('arihant_refresh_token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

apiClient.interceptors.request.use(async (config) => {
  const url = config.url || '';
  if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
    return config;
  }

  let token = sessionStorage.getItem('arihant_access_token');
  const refreshToken = sessionStorage.getItem('arihant_refresh_token');

  if (token && refreshToken) {
    const expMs = getTokenExpiryMs(token);
    if (expMs !== null && expMs - Date.now() < 60_000) {
      token = await refreshAccessToken();
    }
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      if (!sessionStorage.getItem('arihant_refresh_token')) {
        sessionStorage.removeItem('arihant_access_token');
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalRequest);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
