import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      // Relative paths, so the site also works from a sub-folder such as GitHub Pages' /TourMate/
      base: './',
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        // The address of the server in /server. Never put an AI key here: anyone could read it on the site.
        'process.env.AI_URL': JSON.stringify(env.AI_URL ?? process.env.AI_URL ?? '')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
