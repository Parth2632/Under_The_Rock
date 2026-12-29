import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { contentPolicy } from './contentPolicy.ts'

// The server from `server/`, when it runs on this computer. Online, the game and server share one address.
const proxy = { '/api': process.env.SERVER ?? 'http://127.0.0.1:8080' }

export default defineConfig({
  server: { proxy },
  preview: { proxy },
  // Relative paths, so the site also works from a sub-folder such as GitHub Pages.
  base: './',
  // Older phones too: about iOS 15 and Chrome 87 upwards.
  build: {
    target: ['es2020', 'chrome87', 'safari15'],
    // Fonts stay in files of their own: our security rule refuses one written inside the styles.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
  },
  plugins: [react(), contentPolicy()],
  test: {
    environment: 'jsdom',
    globals: true,
    // Some tests play a whole day. That can pass the usual 5 seconds on a busy or slow computer.
    testTimeout: 20000,
    setupFiles: './src/test-setup.ts',
  },
})
