import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), {
    name: 'local-demo-access',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, 'BARBEL_DEMO_');
      server.middlewares.use('/local-demo-access', (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
        if (req.method !== 'GET' || !local.includes(req.socket.remoteAddress) ||
            !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '') ||
            req.headers['sec-fetch-site'] !== 'same-origin') {
          res.writeHead(403).end();
          return;
        }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ USER: env.BARBEL_DEMO_USER, TECHNICIAN: env.BARBEL_DEMO_TECHNICIAN, ADMIN: env.BARBEL_DEMO_ADMIN }));
      });
    },
  }],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', 'three/addons/geometries/RoundedBoxGeometry.js',
      'three/addons/utils/BufferGeometryUtils.js', 'three/addons/controls/OrbitControls.js'],
  },
  // Keep engine code cacheable across workshop edits, behind the lazy scene boundary.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-renderer', test: /three\.module\.js$/ },
          ],
        },
      },
    },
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
