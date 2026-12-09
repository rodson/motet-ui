/**
 * Install commands, in one place: the docs' InstallTabs and the home page's
 * install snippet both read them.
 *
 * The shadcn URL is absolute on purpose (Task 9 rulings): a bare item name
 * would install shadcn's own component of that name. Ruling 54 serves the
 * registry at `<basePath>/r/<name>.json`, which on GitHub Pages is this URL.
 * If the repo moves, change it here (and `GITHUB_URL` in `layout.shared.tsx`).
 */

export const REGISTRY_URL = 'https://rodson.github.io/motet-ui/r'

export const NPM_INSTALL = 'pnpm add motet-ui'

/** `npx shadcn@latest add <registry>/<item>.json` for a registry item name. */
export function shadcnInstall(item: string): string {
  return `npx shadcn@latest add ${REGISTRY_URL}/${item}.json`
}

/** What an npm install imports: the component from the root entry, and the stylesheet once. */
export function npmImports(name: string): string {
  return `import { ${name} } from 'motet-ui'\nimport 'motet-ui/styles.css'`
}

/**
 * What a registry install imports. The registry writes every component to
 * `components/motet/<item>.tsx`; `@/` is the default shadcn alias.
 */
export function shadcnImports(name: string, item: string): string {
  return `import { ${name} } from '@/components/motet/${item}'`
}
