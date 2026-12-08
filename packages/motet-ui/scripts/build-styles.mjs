import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/postcss'
import postcss from 'postcss'
import motetScope from './scope-styles.mjs'

const entry = fileURLToPath(new URL('../src/styles/index.css', import.meta.url))
const out = fileURLToPath(new URL('../dist/styles.css', import.meta.url))

const result = await postcss([tailwindcss(), motetScope()]).process(
  // Import through the file so Tailwind resolves relative `@source` globs
  // against `src/styles/`, not the working directory.
  `@import './index.css';`,
  { from: entry },
)

await mkdir(fileURLToPath(new URL('../dist/', import.meta.url)), { recursive: true })
await writeFile(out, result.css)

console.log(`styles: ${out} (${result.css.length} bytes)`)
