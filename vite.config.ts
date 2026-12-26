import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { contentPolicy } from './contentPolicy.ts'

export default defineConfig({
  // Relative paths, so the site also works from a sub-folder such as GitHub Pages.
  base: './',
  // Older phones too: about iOS 15 and Chrome 87 upwards.
  build: { target: ['es2020', 'chrome87', 'safari15'] },
  plugins: [react(), contentPolicy()],
  test: {
    environment: 'jsdom',
    globals: true,
    // Some tests play a whole day. That can pass the usual 5 seconds on a busy or slow computer.
    testTimeout: 20000,
    setupFiles: './src/test-setup.ts',
  },
})
