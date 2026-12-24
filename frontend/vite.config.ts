import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Vite config for the rewritten frontend.
// - Dev: proxy `/api/*` to the local tracker server (http://localhost:24763).
// - Build: relative base so the output can be loaded from file:// inside NW.js.
export default defineConfig({
    base: './',
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, 'src')
        }
    },
    server: {
        port: 5173,
        strictPort: true,
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:24763',
                changeOrigin: true,
                rewrite: (p) => p.replace(/^\/api/, '')
            }
        }
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'chrome110',
        sourcemap: false
    }
});
