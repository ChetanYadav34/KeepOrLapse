import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser only talks to Vite, which forwards /api calls to Express.
    proxy: { '/api': 'http://localhost:5050' },
  },
});
