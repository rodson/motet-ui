import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/postcss'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import motetScope from './scripts/scope-styles.mjs'

export default defineConfig({
  plugins: [react()],
  // Tests compile CSS with the same two plugins the package build uses, so
  // asserted styles are the styles `dist/styles.css` ships.
  css: { postcss: { plugins: [tailwindcss(), motetScope()] } },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    css: true,
    // Vitest keys a cached CSS module on the file that was imported, not on the
    // files it `@import`s, so editing `src/styles/*.css` can serve a stale
    // compilation (see `tests/styles-freshness.test.tsx`).
    fsModuleCache: false,
  },
})
