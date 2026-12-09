'use client'

import { TypeTable, type TypeNode } from 'fumadocs-ui/components/type-table'
import type { ReactNode } from 'react'
import { useDocsStrings } from './strings'

/**
 * One row of a props table, as written in a page's props module
 * (`content/<lang>/components/props/<group>.ts`). Hand-maintained, never
 * reflected at runtime, so it reads the same in a static export.
 */
export interface PropDoc {
  name: string
  /** The type as a user would write it: `'sm' | 'md'`, `(open: boolean) => void`. */
  type: string
  /** The default, as code: `'md'`, `false`. Omit when there is none. */
  default?: string
  /** One or two sentences. `backticks` render as inline code. */
  description: string
  /** Shown as a marker on the type, not as a column. */
  required?: boolean
}

export interface PropsTableProps {
  props: readonly PropDoc[]
  /** Anchor prefix for the rows (`#<id>-<prop>`). Only set it once per page. */
  id?: string
}

/**
 * A component's props, as Fumadocs' `TypeTable` (themed through the site's
 * `--color-fd-*` mapping to the Motet palette). Each row shows the name and
 * type, with a `required` marker on the type; opening it shows the
 * description, the full type and the default.
 */
export function PropsTable({ props, id }: PropsTableProps) {
  const t = useDocsStrings()
  const type: Record<string, TypeNode> = {}
  for (const prop of props) {
    type[prop.name] = {
      type: <TypeCell type={prop.type} required={prop.required} marker={t.required} />,
      // The row's type column hides in narrow containers; the details keep it.
      typeDescription: <Code>{prop.type}</Code>,
      default: prop.default ? <Code>{prop.default}</Code> : undefined,
      description: <p>{inlineCode(prop.description)}</p>,
      required: prop.required ?? false,
    }
  }
  return <TypeTable id={id} type={type} />
}

function TypeCell({ type, required, marker }: { type: string; required?: boolean; marker: string }) {
  return (
    <span data-slot="type" className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <Code>{type}</Code>
      {required && (
        <span className="rounded-md border border-fd-border bg-fd-secondary px-1.5 py-px font-mono text-[10px] font-medium uppercase tracking-wider text-fd-foreground">
          {marker}
        </span>
      )}
    </span>
  )
}

function Code({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[0.8125rem] text-fd-foreground/90">{children}</code>
}

/** Splits `a `b` c` into text and `<code>` runs. */
function inlineCode(text: string): ReactNode[] {
  return text
    .split(/(`[^`]+`)/g)
    .filter(Boolean)
    .map((run, i) => (run.length > 2 && run.startsWith('`') && run.endsWith('`') ? <code key={i}>{run.slice(1, -1)}</code> : run))
}
