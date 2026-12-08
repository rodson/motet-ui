import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/postcss'
import postcss from 'postcss'

const packageRoot = process.cwd()

type Api = typeof import('../../src/index')

/** The built stylesheet text, read from disk so Vitest's CSS pipeline never touches it. */
export function readDistStyles(): string {
  return readFileSync(join(packageRoot, 'dist/styles.css'), 'utf8')
}

/** The built ESM bundle, the same file `import 'motet-ui'` resolves to. */
export async function loadDist(): Promise<Api> {
  return (await import(/* @vite-ignore */ join(packageRoot, 'dist/index.js'))) as Api
}

/** Appends a `<style>` element to `<head>`; returns a function that removes it. */
export function injectStyle(css: string): () => void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  return () => style.remove()
}

/**
 * Compiles the stylesheet of a Tailwind v4 host (`@import 'tailwindcss'`): its
 * own default layers (theme, preflight in `base`, utilities in `utilities`), its own `--bg-surface`
 * token with a `bg-surface` utility built on it, its own element rules, and one
 * of Motet's base utilities (`border-[var(--mt-border-default)]`), as a host
 * whose content scan reaches Motet's class names would compile it.
 */
export async function compileHostStylesheet(): Promise<string> {
  const source = `
    @import 'tailwindcss' source(none);
    @source inline('bg-surface p-10 px-10 border-[var(--mt-border-default)]');
    @theme inline { --color-surface: var(--bg-surface); }
    @theme { --spacing: 0.5rem; }
    @layer base {
      :root { --bg-surface: rgb(18, 52, 86); }
      h1 { font-size: 32px; }
    }
  `
  const result = await postcss([tailwindcss()]).process(source, {
    from: join(packageRoot, 'tests/packaging/host.css'),
  })
  return result.css
}

const escapeClass = (token: string) => token.replace(/[^a-zA-Z0-9_-]/g, '\\$&')

/**
 * Class tokens present in `root` that the stylesheet has no selector for.
 * Catches a component whose utilities never reached `dist/styles.css`.
 */
export function unstyledClasses(root: ParentNode, css: string): string[] {
  const tokens = new Set<string>()
  root.querySelectorAll('[class]').forEach((el) => {
    el.getAttribute('class')!.split(/\s+/).filter(Boolean).forEach((t) => tokens.add(t))
  })
  tokens.delete('motet')
  // `lucide*` are marker classes the icon library adds; they carry no styles.
  return [...tokens].filter((t) => !t.startsWith('lucide') && !css.includes(`.${escapeClass(t)}`))
}
