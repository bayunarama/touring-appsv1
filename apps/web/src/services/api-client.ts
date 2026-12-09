import axios from 'axios';

import env from '@/config/env';

const apiClient = axios.create({
  baseURL: env.api.baseUrl,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(env.auth.tokenKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default apiClient;
