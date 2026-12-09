import { defineConfig, loadEnv } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

// Env files live in ./env; only VITE_* keys reach the client (read them via src/config/env.ts).
const { publicVars } = loadEnv({ cwd: './env', prefixes: ['VITE_'] });

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://127.0.0.1:39197';

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: { index: './src/main.tsx' },
    define: publicVars,
  },
  resolve: {
    alias: { '@': './src' },
  },
  html: {
    template: './index.html',
  },
  server: {
    port: 54729,
    strictPort: true,
    proxy: {
      '/api': {
        target: BACKEND_URL,
        changeOrigin: true,
        pathRewrite: { '^/api': '' },
      },
    },
  },
});
