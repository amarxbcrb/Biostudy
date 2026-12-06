import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { outDir: '..', emptyOutDir: false, cssCodeSplit: false, minify: true,
    lib: { entry: 'src/main.tsx', name: 'LGKitLib', formats: ['iife'], fileName: () => 'kit.js', cssFileName: 'kit' } },
})
