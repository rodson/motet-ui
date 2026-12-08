import type { Plugin } from 'postcss'

/** Re-roots Tailwind's theme, preflight and Motet utility layers on `.motet`. */
export default function motetScope(): Plugin
