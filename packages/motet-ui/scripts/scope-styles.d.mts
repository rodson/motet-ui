import type { Plugin } from 'postcss'

/** Re-roots Tailwind's theme, preflight and Motet utility layers on `.motet`, and lifts variant utilities into `motet-states`. */
export default function motetScope(): Plugin
