import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, "/api" is proxied to the Express server so you don't need CORS or an env var.
// In production (Vercel), set VITE_API_URL to your Render backend URL + "/api".
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
