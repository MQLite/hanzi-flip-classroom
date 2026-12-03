import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  preview: { host: '127.0.0.1', port: 5174, strictPort: true },
  test: { include: ['tests/**/*.test.js'], environment: 'node' },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        quest: fileURLToPath(new URL('./quest.html', import.meta.url)),
        city: fileURLToPath(new URL('./city.html', import.meta.url)),
        doudouTime: fileURLToPath(new URL('./doudou-time.html', import.meta.url)),
        clockStop: fileURLToPath(new URL('./clock-stop.html', import.meta.url)),
        birthdaySurvey: fileURLToPath(new URL('./birthday-survey.html', import.meta.url)),
        birthdayCalendar: fileURLToPath(new URL('./birthday-calendar.html', import.meta.url)),
        rivers: fileURLToPath(new URL('./rivers.html', import.meta.url)),
        room: fileURLToPath(new URL('./room.html', import.meta.url)),
        yct: fileURLToPath(new URL('./yct.html', import.meta.url)),
      },
      output: {
        manualChunks(id) {
          const path = id.replaceAll('\\', '/');
          if (path.includes('/node_modules/three/')) return 'three';
          if (path.includes('/node_modules/hanzi-writer/')) return 'handwriting';
        },
      },
    },
  },
});
