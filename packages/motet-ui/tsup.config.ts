import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    foundation: 'src/foundation.ts',
    ai: 'src/ai.ts',
    console: 'src/console.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['react', 'react-dom'],
  // Next.js App Router consumers need the directive on every module.
  banner: { js: "'use client'" },
})
