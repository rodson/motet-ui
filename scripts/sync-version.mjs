#!/usr/bin/env node
/**
 * One entry point for every fact derived from packages/motet-ui/package.json's
 * version. `--check` is CI's read-only gate; `--write` is run by the changesets
 * version script so the Version Packages PR carries all derived edits.
 *
 *   node scripts/sync-version.mjs --check [--root <repo-copy>]
 *   node scripts/sync-version.mjs --write [--root <repo-copy>]
 *
 * Root CHANGELOG.md is only *inserted into* when the version is missing: its
 * prose, bullets and publish date stay in human hands.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DEFAULT_ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const modes = args.filter((arg) => arg === '--check' || arg === '--write')
const rootIndex = args.indexOf('--root')
const unknown = args.filter(
  (arg, index) => arg !== '--check' && arg !== '--write' && arg !== '--root' && index !== rootIndex + 1,
)

function fail(message) {
  console.error(`sync-version: ${message}`)
  process.exit(1)
}

if (modes.length !== 1) fail('use exactly one of --check or --write')
if (unknown.length > 0) fail(`unknown argument(s): ${unknown.join(' ')}`)
if (rootIndex >= 0 && !args[rootIndex + 1]) fail('--root needs a directory')
const mode = modes[0]
const root = rootIndex >= 0 ? resolve(args[rootIndex + 1]) : DEFAULT_ROOT

const path = (file) => join(root, file)
const read = (file) => readFileSync(path(file), 'utf8')
const write = (file, text) => writeFileSync(path(file), text)

const packagePath = 'packages/motet-ui/package.json'
if (!existsSync(path(packagePath))) fail(`${packagePath} is missing under ${root}`)
const version = JSON.parse(read(packagePath)).version
if (!/^\d+\.\d+\.\d+(?:[-+].+)?$/.test(version ?? '')) fail(`${packagePath} has no semver version`)
const [major, minorNumber] = version.split('.').map(Number)
const minor = `${major}.${minorNumber}`

/** The newest *published* minor other than this one, so a patch release (0.8.1
 * after 0.8.0) and a major bump (1.0.0 after 0.8.0) both name the last real
 * release line instead of an invented or duplicated one. */
function previousMinorFromHistory() {
  const changelog = existsSync(path('CHANGELOG.md')) ? read('CHANGELOG.md') : ''
  const versions = [...changelog.matchAll(/^##\s+(\d+)\.(\d+)\.(\d+)[^\n]*$/gm)]
  const older = versions.find((match) => `${match[1]}.${match[2]}` !== minor)
  return older ? `${older[1]}.${older[2]}` : null
}
const bold = `**${version}**`

/** Returns the text a derived file should have, given what it contains now. */
function desiredText(file, current) {
  switch (file) {
    case 'apps/docs/content/en/changelog.mdx':
    case 'apps/docs/content/zh/changelog.mdx':
      return current.replace(/\*\*\d+\.\d+\.\d+\*\*/g, bold)
    case 'examples/starter/package.json':
      return current.replace(/("motet-ui"\s*:\s*"\^)\d+\.\d+\.\d+(")/, `$1${version}$2`)
    case 'SECURITY.md': {
      const header = /\| Version \| Supported \|\n\| --- \| --- \|\n(?:\|[^\n]*\n)*/
      if (!header.test(current)) throw new Error(`no supported-versions table in ${file}`)
      const previousMinor = previousMinorFromHistory()
      const rows = [`| ${minor}.x | Yes |`, previousMinor ? `| ${previousMinor}.x | No |` : '']
        .filter(Boolean)
        .join('\n')
      return current.replace(header, `| Version | Supported |\n| --- | --- |\n${rows}\n`)
    }
    case 'CHANGELOG.md':
      return new RegExp(`^##\\s+${version.replace(/\./g, '\\.')}\\s+[—–-]`, 'm').test(current)
        ? current
        : insertChangelogSection(current)
    default:
      throw new Error(`no rule for ${file}`)
  }
}

/** The newest section of the changesets-generated package changelog, as single-line bullets. */
function releaseBullets() {
  const file = 'packages/motet-ui/CHANGELOG.md'
  if (!existsSync(path(file))) return []
  const lines = read(file).split(/\r?\n/)
  const start = lines.findIndex((line) => line.trim() === `## ${version}`)
  if (start < 0) return []
  const end = lines.findIndex((line, index) => index > start && /^## /.test(line))
  const body = lines.slice(start + 1, end < 0 ? lines.length : end)
  const sectionNames = {
    '### Minor Changes': 'Added',
    '### Major Changes': 'Changed',
    '### Patch Changes': 'Fixed',
  }
  const groups = new Map()
  let section = ''
  for (const line of body) {
    if (sectionNames[line.trim()]) {
      section = sectionNames[line.trim()]
      if (!groups.has(section)) groups.set(section, [])
    } else if (/^- /.test(line) && section) {
      const item = line
        .replace(/^- /, '')
        .replace(/^(?:\[#\d+\]\([^)]*\)\s+)?\[`[^`]+`\]\([^)]*\)\s+Thanks\s+\[[^\]]+\]\([^)]*\)!\s+-\s+/, '')
        .trim()
      if (item) groups.get(section).push(item)
    }
  }
  return [...groups].map(([title, items]) => ({ title, items }))
}

function insertChangelogSection(current) {
  const sections = releaseBullets()
  const bullets = sections.length
    ? sections.map(({ title, items }) => `### ${title}\n\n${items.map((item) => `- ${item}`).join('\n')}\n`).join('\n')
    : `### Added\n\n- See \`packages/motet-ui/CHANGELOG.md\` for the ${version} entries.\n`
  const section = [
    `## ${version} — unreleased`,
    '',
    `Release notes for ${version}; edit this paragraph and replace \`unreleased\` with the publish date before merging.`,
    '',
    bullets,
  ].join('\n')
  const firstRelease = current.search(/^## /m)
  if (firstRelease < 0) throw new Error('CHANGELOG.md has no release heading')
  return `${current.slice(0, firstRelease)}${section}\n${current.slice(firstRelease)}`
}

const FILES = [
  'apps/docs/content/en/changelog.mdx',
  'apps/docs/content/zh/changelog.mdx',
  'examples/starter/package.json',
  'SECURITY.md',
  'CHANGELOG.md',
]

const DETAILS = {
  'apps/docs/content/en/changelog.mdx': `expected ${bold}`,
  'apps/docs/content/zh/changelog.mdx': `expected ${bold}`,
  'examples/starter/package.json': `expected ^${version}`,
  'SECURITY.md': `expected | ${minor}.x | Yes |`,
  'CHANGELOG.md': `expected ## ${version} — unreleased (or its publish date)`,
}

const drift = []
for (const file of FILES) {
  if (!existsSync(path(file))) fail(`${file} is missing under ${root}`)
  const current = read(file)
  let desired
  try {
    desired = desiredText(file, current)
  } catch (error) {
    fail(error.message)
  }
  if (desired !== current) drift.push({ file, desired, detail: DETAILS[file] })
}

if (mode === '--check') {
  if (drift.length > 0) {
    for (const { file, detail } of drift) console.error(`version sync: ${version} stale — ${file} (${detail})`)
    console.error('version sync: run `pnpm version:sync` (or `node scripts/sync-version.mjs --write`)')
    process.exit(1)
  }
  console.log(`version sync: ${version} ok`)
} else {
  for (const { file, desired } of drift) write(file, desired)
  console.log(`version sync: ${version} ok (wrote ${drift.length} file(s))`)
}
