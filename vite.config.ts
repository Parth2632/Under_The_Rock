import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Relative paths, so the site also works from a sub-folder such as GitHub Pages.
  base: './',
  // Older phones too: about iOS 15 and Chrome 87 upwards.
  build: { target: ['es2020', 'chrome87', 'safari15'] },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.ts',
  },
})
