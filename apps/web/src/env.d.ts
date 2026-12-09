/// <reference types="@rsbuild/core/types" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_ENV?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AUTH_TOKEN_KEY?: string;
  readonly VITE_MAPBOX_TOKEN?: string;
}

// Phosphor Web ships CSS-only entry points.
declare module '@phosphor-icons/web/*';
