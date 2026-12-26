import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      // Match only `/api` or `/api/...` so SPA route `/api-guide` is never proxied to the backend.
      '^/api(/|$)': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  }
});
