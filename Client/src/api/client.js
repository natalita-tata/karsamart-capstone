import axios from 'axios';

export const TOKEN_KEY = 'karsamart_token';
export const USER_KEY = 'karsamart_user';

export const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    if (status === 401 && ['TOKEN_REVOKED', 'TOKEN_EXPIRED', 'INVALID_TOKEN', 'USER_INACTIVE'].includes(code)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new CustomEvent('karsamart:auth-expired'));
    }
    return Promise.reject(error);
  }
);

export function getApiError(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  return error?.response?.data?.message || error?.message || fallback;
}
