#!/usr/bin/env node
/**
 * Read-only assertion of the GitHub Actions job graph. YAML is not parsed with
 * a dependency: the three files use a small, fixed subset of the syntax, and
 * a line-based reader keeps this check runnable on a bare checkout.
 *
 *   node scripts/check-workflows.mjs [--root <repo-copy>]
 *
 * `--root` lets the docs test suite feed broken fixture copies of .github/.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const rootIndex = args.indexOf('--root')
const root = rootIndex >= 0 ? resolve(args[rootIndex + 1]) : DEFAULT_ROOT
const dir = join(root, '.github/workflows')
const failures = []
const fail = (message) => failures.push(message)

if (!existsSync(dir)) {
  console.error(`workflow graph: missing ${dir}`)
  process.exit(1)
}

/** Jobs, their `uses` and `needs`, plus whether `on.workflow_call` is declared. */
function parse(text) {
  const lines = text.split(/\r?\n/)
  const at = lines.findIndex((line) => /^jobs:\s*$/.test(line))
  const header = lines.slice(0, at < 0 ? lines.length : at).join('\n')
  const out = { callable: /^  workflow_call:/m.test(header), jobs: new Map() }
  if (at < 0) return out

  let job = null
  let inNeeds = false
  for (const line of lines.slice(at + 1)) {
    const name = line.match(/^  ([\w-]+):\s*$/)
    if (name) {
      job = name[1]
      out.jobs.set(job, { uses: null, needs: [] })
      inNeeds = false
      continue
    }
    if (!job || /^\S/.test(line)) continue
    if (/^    \S/.test(line)) inNeeds = false
    const uses = line.match(/^    uses:\s*(\S+)/)
    if (uses) out.jobs.get(job).uses = uses[1]
    const needs = line.match(/^    needs:\s*(.*)$/)
    if (needs) {
      inNeeds = true
      if (needs[1].trim()) out.jobs.get(job).needs.push(needs[1].trim())
    } else if (inNeeds) {
      const item = line.match(/^      -\s+([\w-]+)/)
      if (item) out.jobs.get(job).needs.push(item[1])
    }
  }
  return out
}

const files = readdirSync(dir).filter((file) => /\.ya?ml$/.test(file)).sort()
const graphs = new Map(files.map((file) => [file, parse(readFileSync(join(dir, file), 'utf8'))]))
let jobs = 0

for (const [file, graph] of graphs) {
  jobs += graph.jobs.size
  for (const [job, body] of graph.jobs) {
    for (const need of body.needs) {
      if (!graph.jobs.has(need)) fail(`${file}: ${job} needs ${need} is not a job`)
    }
  }
}

const ci = graphs.get('ci.yml')
if (!ci) fail('ci.yml is missing')
else if (!ci.callable) fail('ci.yml has no workflow_call trigger')
if (ci && !readFileSync(join(dir, 'ci.yml'), 'utf8').includes('pnpm version:check')) {
  fail('ci.yml check job no longer runs pnpm version:check')
}

const gates = [
  ['release.yml', 'release'],
  ['pages.yml', 'build'],
]
for (const [file, job] of gates) {
  const graph = graphs.get(file)
  if (!graph) {
    fail(`${file} is missing`)
    continue
  }
  const check = graph.jobs.get('check')
  if (!check) fail(`${file}: no check job`)
  else if (check.uses !== './.github/workflows/ci.yml') fail(`${file}: check does not call ./.github/workflows/ci.yml`)
  const gated = graph.jobs.get(job)
  if (!gated) fail(`${file}: no ${job} job`)
  else if (!gated.needs.includes('check')) fail(`${file}: ${job} must need check`)
}
const deploy = graphs.get('pages.yml')?.jobs.get('deploy')
if (deploy && !deploy.needs.includes('build')) fail('pages.yml: deploy must need build')

if (failures.length) {
  console.error(`workflow graph: ${failures.length} problem(s)`)
  for (const message of failures) console.error(`  - ${message}`)
  process.exit(1)
}
console.log(`workflow graph: ok (${files.length} workflows, ${jobs} jobs)`)
