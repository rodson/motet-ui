import { createMDX } from 'fumadocs-mdx/next'

/**
 * Served from GitHub Pages as a project site, so every URL lives under
 * `/motet-ui`. Client code that builds URLs by hand (the static search index)
 * reads it from `NEXT_PUBLIC_BASE_PATH`.
 */
const basePath = '/motet-ui'

/** @type {import('next').NextConfig} */
const config = {
  // A static site: no server, so no middleware, redirects or dynamic routes.
  // `/` -> `/en/` is `public/index.html`.
  output: 'export',
  basePath,
  // GitHub Pages serves `en/index.html` for `/motet-ui/en/`.
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  transpilePackages: ['motet-ui'],
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // `next dev` otherwise writes an AGENTS.md into the app on every start.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

// `defineDocs` (the `fumadocs-mdx/macro` API) is called in `lib/source.ts`. The
// macro's `include` is left at its default: Turbopack matches rule globs from
// the monorepo root, so an app-relative pattern like `lib/**` never matches.
const withMDX = createMDX()

export default withMDX(config)
