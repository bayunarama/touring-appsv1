export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN as string,
  vapidPublicKey: import.meta.env.VITE_VAPID_PUBLIC_KEY as string,
  apiUrl: (import.meta.env.VITE_API_URL as string) || 'http://localhost:8000',
};
