import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { build } from '../build.mjs'
import { APP_DIR, BASE_URL, OUT_DIR, readItems, TMP_DIR } from './helpers.mjs'

/**
 * Runs the generator once for the suite, then installs every emitted item into
 * `.tmp/app` the way `npx shadcn add` would: each file at its `target`, plus
 * the stock `lib/utils.ts` and a shadcn-style `tsconfig.json`.
 *
 * `.tmp` sits inside the registry package so bare imports (`react`,
 * `lucide-react`, ...) resolve through its `node_modules`, as they would in a
 * real app.
 */
export default async function setup() {
  await rm(TMP_DIR, { recursive: true, force: true })
  await build({ outDir: OUT_DIR, baseUrl: BASE_URL, log: () => {} })

  const write = async (path, content) => {
    await mkdir(dirname(join(APP_DIR, path)), { recursive: true })
    await writeFile(join(APP_DIR, path), content)
  }

  for (const item of Object.values(await readItems())) {
    for (const file of item.files ?? []) await write(file.target, file.content)
  }

  // What `npx shadcn init` writes; the generated code imports it directly.
  await write(
    'lib/utils.ts',
    `import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
`,
  )

  // A stock shadcn/Next tsconfig, with `react-jsx` so `tsc` checks the JSX
  // runtime types without a framework plugin.
  await write(
    'tsconfig.json',
    `${JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2017',
          lib: ['dom', 'dom.iterable', 'esnext'],
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: 'esnext',
          moduleResolution: 'bundler',
          resolveJsonModule: true,
          isolatedModules: true,
          skipLibCheck: true,
          jsx: 'react-jsx',
          paths: { '@/*': ['./*'] },
        },
        include: ['**/*.ts', '**/*.tsx'],
      },
      null,
      2,
    )}\n`,
  )
}
