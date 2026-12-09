import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it } from 'vitest'
import { APP_DIR, REGISTRY_DIR } from './helpers.mjs'

const run = promisify(execFile)

describe('compiles', () => {
  it('type-checks every generated file inside a stock shadcn app layout', async () => {
    // `.tmp/app` holds every item installed at its target plus `lib/utils.ts`
    // and a tsconfig with `paths: { "@/*": ["./*"] }`, strict, react-jsx (see
    // global-setup.mjs). Types come from this package's node_modules.
    const tsc = join(REGISTRY_DIR, 'node_modules/.bin/tsc')
    const result = await run(tsc, ['-p', join(APP_DIR, 'tsconfig.json'), '--listFilesOnly'], {
      cwd: APP_DIR,
    })
    const listed = result.stdout.split('\n').filter((line) => line.startsWith(APP_DIR))
    expect(listed.some((file) => file.endsWith('components/motet/chat-message.tsx'))).toBe(true)
    expect(listed.some((file) => file.endsWith('lib/motet/layer-stack.ts'))).toBe(true)

    const check = await run(tsc, ['-p', join(APP_DIR, 'tsconfig.json')], { cwd: APP_DIR }).then(
      () => ({ code: 0, output: '' }),
      (error) => ({ code: error.code, output: `${error.stdout}${error.stderr}` }),
    )
    expect(check.output).toBe('')
    expect(check.code).toBe(0)
  }, 120_000)
})
