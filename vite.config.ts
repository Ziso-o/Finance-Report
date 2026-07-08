import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /api/* 요청은 경량 Node 프록시(server/proxy.ts, :8787)로 전달해 CORS를 우회한다.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
});
