import { defineConfig } from 'vite';

export default defineConfig({
  // relative asset paths let the build run from any folder
  base: './',
  build: { rolldownOptions: { input: { main: 'index.html', palanca: 'palanca.html' } } },
});
