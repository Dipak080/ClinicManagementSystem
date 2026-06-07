import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => ({
  // Dev: served at http://localhost:3000/
  // Production: served at https://codesksoftwares.com/doctor-consultancy/
  base: mode === 'production' ? '/doctor-consultancy/' : '/',

  plugins: [
    react(),
    tailwindcss(),
  ],

  server: {
    port: 3000,
    open: true,
  },

  preview: {
    port: 4173,
  },

  build: {
    outDir: 'dist',
    sourcemap: mode !== 'production',
  },
}))
