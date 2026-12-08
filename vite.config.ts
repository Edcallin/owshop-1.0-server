import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Без inline-полифила modulepreload: CSP запрещает встроенные скрипты
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          // Библиотеки грузятся отдельным файлом и кешируются между релизами
          vendor: ['react', 'react-dom', 'react-router'],
        },
      },
    },
  },
  server: {
    port: 3002,
    proxy: {
      '/api': { target: 'http://127.0.0.1:4000', changeOrigin: true },
    },
    // Папка проекта лежит в OneDrive: редакторы и агенты пишут файлы через
    // временные каталоги вида `.Toys.tsx.<pid>.tmpdir`, и watcher на них падал
    // с EBUSY. Такие каталоги исключаем — на реальные файлы это не влияет.
    watch: {
      ignored: ['**/*.tmpdir/**', '**/.*.tmpdir/**'],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
