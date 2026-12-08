import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // `@/` is the generated shadcn app laid out by tests/global-setup.mjs, so
    // generated imports (`@/lib/utils`, `@/components/motet/*`) resolve exactly
    // as they would after `npx shadcn add`.
    alias: { '@': fileURLToPath(new URL('./.tmp/app', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.mjs'],
    // Builds the registry once and installs it into `.tmp/app` before any test
    // file is loaded.
    globalSetup: ['./tests/global-setup.mjs'],
  },
})
