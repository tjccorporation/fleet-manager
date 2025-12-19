import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/fleet-manager/', // <--- ต้องตรงกับ GitHub Pages repository name
  build: {
    chunkSizeWarningLimit: 1000, // เพิ่ม limit เพื่อไม่ให้เตือน
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          leaflet: ['leaflet', 'react-leaflet', 'react-leaflet-cluster']
        }
      }
    }
  }
});
