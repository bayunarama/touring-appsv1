// The only module allowed to read import.meta.env. Keys come from apps/web/env/.env.
const env = {
  app: {
    name: import.meta.env.VITE_APP_NAME ?? 'RideTogether',
    env: import.meta.env.VITE_APP_ENV ?? 'development',
  },
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  },
  auth: {
    tokenKey: import.meta.env.VITE_AUTH_TOKEN_KEY ?? 'rt_access_token',
  },
  map: {
    mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN ?? '',
  },
} as const;

export default env;
