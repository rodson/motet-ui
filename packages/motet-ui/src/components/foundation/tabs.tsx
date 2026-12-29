'use client'

import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'
import { useRovingIndex } from '../../lib/use-roving-index'

export interface TabItem<T extends string> {
  value: T
  label: string
  count?: number
}

export interface TabsProps<T extends string>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  items: TabItem<T>[]
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  /** `'sm'` fits more tabs in a narrow row; defaults to `'md'`. */
  size?: 'sm' | 'md'
}

function TabsInner<T extends string>(
  { items = [], value: valueProp, defaultValue, onChange, size = 'md', className, ...props }: TabsProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const [value, setValue] = useControllableState<T | undefined>({
    value: valueProp,
    defaultValue: defaultValue ?? items[0]?.value,
    onChange: (next) => {
      if (next !== undefined) onChange?.(next)
    },
  })

  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.value === value),
  )
  const select = (next: T) => {
    if (next !== value) setValue(next)
  }
  // Automatic activation: moving focus with the arrow keys selects the tab.
  const { getItemProps } = useRovingIndex({
    count: items.length,
    activeIndex,
    onActiveIndexChange: (index) => {
      const item = items[index]
      if (item) select(item.value)
    },
  })

  return (
    <div
      ref={ref}
      role="tablist"
      className={cn('flex items-center border-b border-[var(--mt-border-subtle)]', size === 'sm' ? 'gap-0.5' : 'gap-1', className)}
      {...props}
    >
      {items.map((item, index) => {
        const active = index === activeIndex
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            {...getItemProps(index)}
            onClick={() => select(item.value)}
            className={cn(
              'relative flex shrink-0 items-center whitespace-nowrap font-medium transition-colors cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)] rounded-sm',
              size === 'sm' ? 'gap-1 px-2 py-2 text-xs' : 'gap-1.5 px-3 py-2.5 text-[13px]',
              active
                ? 'text-[var(--mt-text-primary)]'
                : 'text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-secondary)]',
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span className="rounded-full bg-[var(--mt-bg-subtle)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--mt-text-secondary)]">
                {item.count}
              </span>
            )}
            {active && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute bottom-0 h-[2px] rounded-full bg-[var(--mt-text-primary)]',
                  size === 'sm' ? 'left-1.5 right-1.5' : 'left-2 right-2',
                )}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

export const Tabs = forwardRef(TabsInner) as <T extends string>(
  props: TabsProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement | null
