import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // three.js pesa ~1 MB; solo se descarga cuando se abre la esfera (import dinámico).
  build: { chunkSizeWarningLimit: 1300 },
});
