import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API is proxied so cookies stay same-origin (no CORS headaches).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: { '/api': { target: process.env.VITE_API_TARGET || 'http://localhost:4000', changeOrigin: true } },
  },
});
