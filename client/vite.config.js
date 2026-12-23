import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import dotenv from 'dotenv';
dotenv.config();

const serverApi =
  process.env.server_api || process.env.VITE_API_URL || 'http://localhost:5000';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: serverApi,
        changeOrigin: true,
      },
    },
  },
})
