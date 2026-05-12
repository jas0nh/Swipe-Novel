import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { llmRoutePlugin } from './server/llmRoutes';

export default defineConfig({
  plugins: [react(), llmRoutePlugin()],
  server: {
    host: true,
    port: 5173
  },
  preview: {
    host: true,
    port: 4173
  }
});
