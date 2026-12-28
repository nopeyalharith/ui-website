import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          'ml-weights': ['./src/data/modelWeights.json'],
          'dataset-stats': ['./src/data/datasetStats.json'],
          'vendor-motion-3d': ['three', 'gsap', '@gsap/react'],
        },
      },
    },
  },
});
