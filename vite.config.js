import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), anim: resolve(__dirname, 'anim.html'), game: resolve(__dirname, 'game.html') } },
  },
});
