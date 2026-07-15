import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 项目站：https://100cm.github.io/tli-alun-life/
export default defineConfig({
  base: '/tli-alun-life/',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
})
