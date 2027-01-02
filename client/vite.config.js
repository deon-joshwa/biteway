import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev proxy: the client only ever talks to /api (see docs/api.md, AGENTS.md §2.5).
// The Express server (BACKEND, B00) listens on port 5000 by default.
const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}', 'src/**/*.test.{js,jsx}'],
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
