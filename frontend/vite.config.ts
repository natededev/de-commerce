import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';

// Bundle analysis and the NODE_ENV define are production-only: running the
// visualizer on every dev rebuild wastes time, and hardcoding
// process.env.NODE_ENV = "production" in development breaks Vite's own
// dev-mode behavior.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === 'production'
      ? [
          visualizer({
            filename: 'stats.html',
            open: false,
            gzipSize: true,
            brotliSize: true,
          }),
        ]
      : []),
  ],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    port: 8080,
    // host: true allows LAN access and auto-increments the port if 8080 is busy.
    host: true,
  },

  build: {
    minify: 'esbuild',
    sourcemap: true,
    cssCodeSplit: true,

    rollupOptions: {
      output: {
        // Manual chunks keep vendor code in cacheable, rarely-changing files.
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          ui: ['@radix-ui/react-select', '@radix-ui/react-tooltip'],
          forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
          icons: ['lucide-react'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },

  // Vite already sets NODE_ENV correctly for dev/preview; only pin it for builds.
  ...(mode === 'production' && {
    define: {
      'process.env.NODE_ENV': '"production"',
    },
  }),

  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
}));
