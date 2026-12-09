import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const lib = (file: string) => fileURLToPath(new URL(`../../packages/motet-ui/src/${file}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Tests run against the library source, so they never need `pnpm --filter
    // motet-ui build` first. The app itself imports the built package.
    alias: [
      { find: /^motet-ui\/styles\.css$/, replacement: fileURLToPath(new URL('./tests/fixtures/empty.css', import.meta.url)) },
      { find: /^motet-ui\/(foundation|ai|console)$/, replacement: lib('$1.ts') },
      { find: /^motet-ui$/, replacement: lib('index.ts') },
      { find: /^@\//, replacement: fileURLToPath(new URL('./', import.meta.url)) },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
