import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/NomuJourney/',
  server: { port: 5224, strictPort: true },
  preview: { port: 5224 },
})
