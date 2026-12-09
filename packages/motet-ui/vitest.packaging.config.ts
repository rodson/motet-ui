import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Packaging tests exercise the BUILT package (`dist/index.js` + `dist/styles.css`),
// so this config deliberately has no Motet CSS pipeline and no global
// stylesheet: each test injects `dist/styles.css` itself, the way a consumer's
// bundler would. Run through `pnpm test:packaging`, which builds first.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['tests/packaging/**/*.test.{ts,tsx}'],
    setupFiles: [fileURLToPath(new URL('./tests/packaging/setup.ts', import.meta.url))],
    fsModuleCache: false,
  },
})
