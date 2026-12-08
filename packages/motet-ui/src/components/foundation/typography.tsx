import { createElement, forwardRef, type ElementType, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export type TypographyVariant = 'display' | 'title' | 'subtitle' | 'body' | 'caption'

export interface TypographyProps extends HTMLAttributes<HTMLElement> {
  variant?: TypographyVariant
  /** Rendered element. Defaults per variant; styles never depend on it. */
  as?: ElementType
}

const variantStyles: Record<TypographyVariant, string> = {
  display:
    'text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.15] text-[var(--mt-text-primary)]',
  title: 'text-2xl font-semibold tracking-tight text-[var(--mt-text-primary)]',
  subtitle: 'text-xl font-semibold tracking-tight text-[var(--mt-text-primary)]',
  body: 'text-sm text-[var(--mt-text-secondary)]',
  caption: 'text-xs text-[var(--mt-text-tertiary)]',
}

const defaultTag: Record<TypographyVariant, ElementType> = {
  display: 'h1',
  title: 'h2',
  subtitle: 'h3',
  body: 'p',
  caption: 'span',
}

export const Typography = forwardRef<HTMLElement, TypographyProps>(function Typography(
  { variant = 'body', as, className, ...props },
  ref,
) {
  return createElement(as ?? defaultTag[variant], {
    ref,
    className: cn(variantStyles[variant], className),
    ...props,
  })
})
