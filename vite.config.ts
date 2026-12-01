import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative Pfade, damit die Seite unter jeder Adresse läuft (GitHub Pages, eigene Domain).
export default defineConfig({
  base: './',
  plugins: [react()],
})
