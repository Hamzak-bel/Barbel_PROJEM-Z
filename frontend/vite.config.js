import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', 'three/addons/geometries/RoundedBoxGeometry.js',
      'three/addons/utils/BufferGeometryUtils.js'],
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080/servis',
        changeOrigin: true,
      },
    },
  },
});
