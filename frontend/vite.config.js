import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_BASE: carpeta donde se publica el frontend en el hosting ("/" si va en la raíz o en un subdominio).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: env.VITE_BASE || '/',
    plugins: [react()],
    server: {
      port: 5173,
      // En desarrollo, /api se envía al servidor PHP:  php -S 127.0.0.1:8000 -t public public/index.php
      proxy: { '/api': { target: env.VITE_API_PROXY || 'http://127.0.0.1:8000', changeOrigin: false } },
    },
    build: { outDir: 'dist', sourcemap: false },
    test: { environment: 'node' },
  };
});
