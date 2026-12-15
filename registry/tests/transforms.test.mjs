import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cssFromBase, cssVarsFromTokens, ensureUseClient, rewriteImports } from '../transforms.mjs'

const at = (file) => `/src/${file}`
const options = { srcDir: '/src' }
const BASE_CSS = fileURLToPath(new URL('../../packages/motet-ui/src/styles/base.css', import.meta.url))

describe('rewriteImports', () => {
  it('maps lib/utils to @/lib/utils, other libs to @/lib/motet, components to @/components/motet', () => {
    const source = [
      "import { cn } from '../../lib/utils'",
      "import { MotetPortal } from '../../lib/portal'",
      "import { Kbd } from './kbd'",
      "import { Button } from '../foundation/button'",
      "import type { ToolCallData } from './tool-call-card'",
      "export { X } from './x'",
    ].join('\n')
    const { code, internal } = rewriteImports(source, { ...options, file: at('components/ai/chat-message.tsx') })
    expect(code).toBe(
      [
        "import { cn } from '@/lib/utils'",
        "import { MotetPortal } from '@/lib/motet/portal'",
        "import { Kbd } from '@/components/motet/kbd'",
        "import { Button } from '@/components/motet/button'",
        "import type { ToolCallData } from '@/components/motet/tool-call-card'",
        "export { X } from '@/components/motet/x'",
      ].join('\n'),
    )
    expect(internal).toEqual([
      'lib/portal',
      'components/ai/kbd',
      'components/foundation/button',
      'components/ai/tool-call-card',
      'components/ai/x',
    ])
  })

  it('rewrites sibling imports inside lib/', () => {
    const { code, internal } = rewriteImports("import { pushLayer } from './layer-stack'", {
      ...options,
      file: at('lib/focus-trap.ts'),
    })
    expect(code).toBe("import { pushLayer } from '@/lib/motet/layer-stack'")
    expect(internal).toEqual(['lib/layer-stack'])
  })

  it('collects bare package imports by package name', () => {
    const { packages } = rewriteImports(
      [
        "import { X } from 'lucide-react'",
        "import { useFloating } from '@floating-ui/react-dom'",
        "import { createPortal } from 'react-dom'",
        "import type { ReactNode } from 'react'",
        "import { jsx } from 'react/jsx-runtime'",
      ].join('\n'),
      { ...options, file: at('lib/position.ts') },
    )
    expect(packages).toEqual(['@floating-ui/react-dom', 'lucide-react', 'react', 'react-dom'])
  })

  it('leaves look-alike strings and comments alone', () => {
    const source = "// import x from './nope'\nconst s = \"from './nope'\"\nimport { cn } from '../../lib/utils'"
    const { code } = rewriteImports(source, { ...options, file: at('components/ai/a.tsx') })
    expect(code).toBe("// import x from './nope'\nconst s = \"from './nope'\"\nimport { cn } from '@/lib/utils'")
  })

  it('refuses an import that leaves the library or lands in an unknown folder', () => {
    expect(() =>
      rewriteImports("import x from '../../../package.json'", { ...options, file: at('components/ai/a.tsx') }),
    ).toThrow(/outside/)
    expect(() =>
      rewriteImports("import x from '../../styles/tokens.css'", { ...options, file: at('components/ai/a.tsx') }),
    ).toThrow(/styles\/tokens\.css/)
    expect(() =>
      rewriteImports("import x from '@/lib/utils'", { ...options, file: at('components/ai/a.tsx') }),
    ).toThrow(/alias/)
  })
})

describe('ensureUseClient', () => {
  it('keeps an existing directive and adds one where the npm banner would', () => {
    expect(ensureUseClient("'use client'\n\nimport x from 'y'\n")).toBe("'use client'\n\nimport x from 'y'\n")
    expect(ensureUseClient("import x from 'y'\n")).toBe("'use client'\n\nimport x from 'y'\n")
    expect(ensureUseClient('"use client"\nimport x from \'y\'\n')).toBe('"use client"\nimport x from \'y\'\n')
    expect(ensureUseClient("/* doc */\nimport x from 'y'\n")).toBe("'use client'\n\n/* doc */\nimport x from 'y'\n")
  })
})

describe('cssVarsFromTokens', () => {
  const css = `
/* comment with --mt-fake: 1; */
.motet {
  color-scheme: dark;
  --mt-a: #000;
  --mt-shadow:
    0 1px 2px rgba(0, 0, 0, 0.5), 0 0 0 1px red inset;
  --mt-same: 1px;
}
.motet[data-mt-theme='paper'] {
  color-scheme: light;
  --mt-a: #fff;
  --mt-shadow: none;
}`

  it('maps Obsidian to dark and Paper to light, keys without --, Paper inheriting the rest', () => {
    expect(cssVarsFromTokens(css)).toEqual({
      light: { 'mt-a': '#fff', 'mt-shadow': 'none', 'mt-same': '1px' },
      dark: {
        'mt-a': '#000',
        'mt-shadow': '0 1px 2px rgba(0, 0, 0, 0.5), 0 0 0 1px red inset',
        'mt-same': '1px',
      },
    })
  })

  it('rejects tokens outside --mt-*, unknown blocks, and Paper-only tokens', () => {
    expect(() => cssVarsFromTokens('.motet { --text-primary: red; }')).toThrow(/--mt-/)
    expect(() => cssVarsFromTokens('.other { --mt-a: red; }')).toThrow(/\.other/)
    expect(() =>
      cssVarsFromTokens(".motet { --mt-a: 1; } .motet[data-mt-theme='paper'] { --mt-b: 2; }"),
    ).toThrow(/--mt-b/)
  })
})

describe('cssFromBase', () => {
  const css = `
.motet { color: red; }
.motet, .motet * { border-color: blue; }
.motet code { font-family: mono; }
.motet-x {
  background: linear-gradient(
    90deg,
    red 0%
  );
  -webkit-background-clip: text;
  /* inline comment */
  animation: motet-k 1s linear infinite;
}
@keyframes motet-k {
  0%,
  100% { opacity: 1; }
  50% { opacity: 0.5; }
}
.motet[data-motet-portal] { display: contents; }
`

  it('keeps keyframes, motet-* classes and the portal rule, inside @layer components', () => {
    expect(cssFromBase(css)).toEqual({
      '@layer components': {
        '.motet-x': {
          background: 'linear-gradient( 90deg, red 0% )',
          '-webkit-background-clip': 'text',
          animation: 'motet-k 1s linear infinite',
        },
        '@keyframes motet-k': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.5' } },
        '.motet[data-motet-portal]': { display: 'contents' },
      },
    })
  })

  it('rejects keyframes outside the motet- namespace', () => {
    expect(() => cssFromBase('@keyframes spin { to { opacity: 1 } }')).toThrow(/spin/)
  })

  it('keeps every standalone motet-* selector, including states and lists', () => {
    expect(cssFromBase('.motet-x:hover, .motet-y::after { color: red; }')).toEqual({
      '@layer components': { '.motet-x:hover, .motet-y::after': { color: 'red' } },
    })
  })

  it('refuses a rule it can neither ship nor attribute to the .motet root', () => {
    expect(() => cssFromBase('.foo { color: red; }')).toThrow(/\.foo/)
    expect(() => cssFromBase('.motet-x, .motet code { color: red; }')).toThrow(/\.motet-x, \.motet code/)
    expect(() => cssFromBase('.motetish { color: red; }')).toThrow(/\.motetish/)
  })

  it('ships markdown styles in the theme css', async () => {
    // The real `base.css`, not a fixture: the guard is that the built-in
    // renderer's styling survives into `motet-theme` for registry consumers.
    const result = cssFromBase(await readFile(BASE_CSS, 'utf8'))
    const shipped = result['@layer components']
    expect(shipped['.motet-markdown']['white-space']).toBe('pre-line')
    expect(shipped['.motet-markdown pre']['white-space']).toBe('pre')
    expect(shipped).toHaveProperty(['.motet-markdown-streaming .motet-markdown'])
    expect(shipped['.motet-markdown-streaming .motet-markdown']).toEqual({ display: 'contents' })
    expect(shipped['.motet-markdown pre']).toEqual({ 'white-space': 'pre' })
    expect(shipped['.motet-markdown-code']).toEqual({ margin: '0.9em 0' })
    // The inline rule is one comma list of paragraph and heading selectors.
    const inline = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
      .map((tag) => `.motet-markdown-streaming .motet-markdown > ${tag}:last-child`)
      .join(', ')
    expect(shipped[inline]).toEqual({ display: 'inline' })
    expect(shipped).not.toHaveProperty(['.motet-markdown-streaming .motet-markdown > :last-child'])
  })
})
