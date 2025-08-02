import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/suCurPlanner/',   // repo adın neyse aynen yaz
  plugins: [react()],
})