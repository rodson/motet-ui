/**
 * Reads a component's props out of its `.tsx` source with a few regexes. No
 * TypeScript compiler: the library's props interfaces are flat, so brace
 * matching and one-line members are enough, and this stays dependency-free.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface SourceProp {
  name: string
  /** The type text, whitespace-collapsed, with a same-file alias expanded. */
  type: string
  required: boolean
}

export const normalize = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/^\|\s*/, '')
    .replace(/;$/, '')
    .trim()

/** The text between the braces that open at `from`, and the index after the close. */
function braceBody(source: string, from: number): string {
  let depth = 0
  for (let i = from; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}' && --depth === 0) return source.slice(from + 1, i)
  }
  throw new Error('unbalanced braces')
}

/** Members declared at depth 1 of an interface body (nested object types are skipped). */
function members(body: string): SourceProp[] {
  const out: SourceProp[] = []
  let depth = 0
  let current = ''
  const flush = () => {
    const m = /^\s*(?:readonly\s+)?(\w+)(\??):\s*([\s\S]*?)\s*;?\s*$/.exec(
      current.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''),
    )
    if (m) out.push({ name: m[1], required: m[2] !== '?', type: normalize(m[3]) })
    current = ''
  }
  for (const ch of body) {
    if ('{(<['.includes(ch)) depth++
    else if ('})>]'.includes(ch) && !(ch === '>' && current.endsWith('='))) depth--
    if (depth === 0 && (ch === ';' || ch === '\n') && /\S/.test(current.replace(/\/\*[\s\S]*?\*\//g, ''))) {
      // A newline ends a member only when its type is complete; multi-line unions continue.
      if (ch === '\n' && /[|&:,=]\s*$/.test(current.trim())) {
        current += ch
        continue
      }
      flush()
      continue
    }
    current += ch
  }
  flush()
  return out
}

function aliasOf(name: string, sources: string[]): string | undefined {
  if (!/^\w+$/.test(name)) return undefined // only a bare identifier can be an alias
  for (const source of sources) {
    const m = new RegExp(`export type ${name}(?:<[^>]*>)?\\s*=\\s*([\\s\\S]*?)(?:\\n\\s*\\n|\\nexport |\\nconst |\\nfunction )`).exec(
      source + '\n\n',
    )
    if (m) return normalize(m[1])
  }
  return undefined
}

/**
 * Index of the `{` that opens an interface body, starting after its name. A
 * generic constraint (`<T extends { id: string }>`) can hold braces of its own,
 * so anything inside `<…>` is skipped.
 */
function bodyBrace(source: string, from: number): number {
  let angle = 0
  for (let i = from; i < source.length; i++) {
    const ch = source[i]
    if (ch === '<') angle++
    else if (ch === '>' && source[i - 1] !== '=') angle--
    else if (ch === '{' && angle === 0) return i
  }
  throw new Error('interface without a body')
}

/** `export interface <name>` header and body, or undefined. */
function findInterface(name: string, sources: string[]) {
  for (const source of sources) {
    const m = new RegExp(`export interface ${name}\\b`).exec(source)
    if (!m) continue
    const open = bodyBrace(source, m.index + m[0].length)
    return { header: source.slice(m.index, open), body: braceBody(source, open) }
  }
  return undefined
}

/**
 * The public props of `<propsName>`: its own members plus those inherited from
 * another interface in `sources` (`extends X` / `Omit<X, 'a' | 'b'>`). Props
 * inherited from DOM attribute types are not listed; they are spread props.
 */
export function sourceProps(propsName: string, sources: string[]): SourceProp[] {
  const found = findInterface(propsName, sources)
  if (!found) return [] // `type KbdProps = HTMLAttributes<HTMLElement>`: DOM props only
  const own = members(found.body).map((p) => ({
    ...p,
    type: aliasOf(p.type, sources) ?? p.type,
  }))
  const inherited: SourceProp[] = []
  const omit = /extends\s+Omit<\s*(\w+)\s*,([^>]*)>/.exec(found.header)
  const plain = /extends\s+(\w+Props)\b(?!<)/.exec(found.header)
  const base = omit?.[1] ?? plain?.[1]
  if (base && findInterface(base, sources)) {
    const omitted = new Set([...(omit?.[2] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]))
    for (const p of sourceProps(base, sources)) if (!omitted.has(p.name)) inherited.push(p)
  }
  const ownNames = new Set(own.map((p) => p.name))
  return [...own, ...inherited.filter((p) => !ownNames.has(p.name))]
}

/** `name = <default>` in a destructuring pattern, as written, or undefined. */
export function sourceDefault(name: string, source: string): string | undefined {
  const m = new RegExp(`[{,\\s]${name}\\s=\\s([^,}\\n]+?)\\s*[,}\\n]`).exec(source)
  return m?.[1].trim()
}

/** Every `.tsx` source in a directory, for resolving shared interfaces and aliases. */
export function readGroupSources(dir: string, first: string): string[] {
  const own = readFileSync(join(dir, first), 'utf8')
  const rest = readdirSync(dir)
    .filter((f) => f.endsWith('.tsx') && f !== first)
    .map((f) => readFileSync(join(dir, f), 'utf8'))
  return [own, ...rest]
}
