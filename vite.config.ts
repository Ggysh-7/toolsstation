import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 1455 },
  css: { postcss: './postcss.config.js' },
  optimizeDeps: {
    include: ['react', 'react-dom', 'pptxgenjs', 'pdf-lib', 'tesseract.js', 'gif.js'],
  },
})
