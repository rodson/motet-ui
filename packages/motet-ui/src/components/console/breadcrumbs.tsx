import { ChevronRight } from 'lucide-react'
import { forwardRef, Fragment, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface BreadcrumbItem {
  id: string
  label: string
  href?: string
}

export interface BreadcrumbsProps extends HTMLAttributes<HTMLElement> {
  items: BreadcrumbItem[]
  onNavigate?: (id: string) => void
}

const linkClass =
  'text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] rounded-sm'

export const Breadcrumbs = forwardRef<HTMLElement, BreadcrumbsProps>(function Breadcrumbs(
  { items, onNavigate, className, ...props },
  ref,
) {
  return (
    <nav ref={ref} aria-label="Breadcrumb" className={cn('text-xs', className)} {...props}>
      <ol className="flex items-center flex-wrap gap-1.5">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <Fragment key={item.id}>
              <li className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronRight
                    className="h-3.5 w-3.5 text-[var(--mt-text-muted)]"
                    aria-hidden="true"
                  />
                )}
                {isLast ? (
                  <span aria-current="page" className="font-medium text-[var(--mt-text-primary)]">
                    {item.label}
                  </span>
                ) : item.href ? (
                  <a href={item.href} className={linkClass}>
                    {item.label}
                  </a>
                ) : onNavigate ? (
                  <button type="button" onClick={() => onNavigate(item.id)} className={linkClass}>
                    {item.label}
                  </button>
                ) : (
                  <span className="text-[var(--mt-text-tertiary)]">{item.label}</span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
})
