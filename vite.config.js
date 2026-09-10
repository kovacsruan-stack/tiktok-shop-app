import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react()],
    define: {
      'import.meta.env.IMAGE_PROVIDER': JSON.stringify(env.IMAGE_PROVIDER || 'mock'),
      'import.meta.env.VIDEO_PROVIDER': JSON.stringify(env.VIDEO_PROVIDER || 'mock'),
      'import.meta.env.OPENAI_IMAGE_MODEL': JSON.stringify(env.OPENAI_IMAGE_MODEL || ''),
      'import.meta.env.GEMINI_VIDEO_MODEL': JSON.stringify(env.GEMINI_VIDEO_MODEL || ''),
    },
    server: {
      proxy: {
        '/api': 'http://localhost:8787',
      },
    },
  }
})
