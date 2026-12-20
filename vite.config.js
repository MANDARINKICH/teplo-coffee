import { defineConfig } from 'vite'
export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    emptyOutDir: mode !== 'offline',
    assetsInlineLimit: mode === 'offline' ? 2_000_000 : 4096,
    chunkSizeWarningLimit: mode === 'offline' ? 2500 : 900,
  },
}))
