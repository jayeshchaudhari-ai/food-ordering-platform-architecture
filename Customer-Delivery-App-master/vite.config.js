import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    open: true,
    headers: {
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000',
    },
    hmr: {
      host: 'localhost', // Change to your IP if needed
      port: 5174,
      protocol: 'ws',
    }
  },
  define: {
    'process.env': process.env
  },
  assetsInclude: ['**/*.mp3', '**/*.m4a'],
})