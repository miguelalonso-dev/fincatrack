// Configuración de Vite: React, Tailwind y proxy hacia la API.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Las peticiones a /api se reenvían al servidor Express,
    // así el navegador no tiene problemas de CORS en desarrollo.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
