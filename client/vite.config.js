import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { publicData } from './scripts/public-data.mjs'

// @sai 는 서버와 함께 쓰는 답변 엔진이다. 화면에는 gate.mjs 와 그 아래 파일만 들어간다
export default defineConfig({
  plugins: [publicData(), react()],
  resolve: { alias: { '@sai': fileURLToPath(new URL('../server/sovereign', import.meta.url)), minisearch: fileURLToPath(new URL('./node_modules/minisearch', import.meta.url)) } },
  server: { port: 5173, fs: { allow: ['.', '../server/sovereign'] } },
  build: { sourcemap: false }
})
