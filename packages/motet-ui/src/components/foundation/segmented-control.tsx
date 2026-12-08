'use client'

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'
import { useRovingIndex } from '../../lib/use-roving-index'

export interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  icon?: ReactNode
}

export interface SegmentedControlProps<T extends string>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: SegmentedOption<T>[]
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  size?: 'xs' | 'sm' | 'md'
}

const pads = {
  xs: 'px-2.5 py-1 text-[11px]',
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-3.5 py-2 text-[13px]',
}

function SegmentedControlInner<T extends string>(
  {
    options = [],
    value: valueProp,
    defaultValue,
    onChange,
    size = 'sm',
    className,
    ...props
  }: SegmentedControlProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const [value, setValue] = useControllableState<T | undefined>({
    value: valueProp,
    defaultValue: defaultValue ?? options[0]?.value,
    onChange: (next) => {
      if (next !== undefined) onChange?.(next)
    },
  })

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const select = (next: T) => {
    if (next !== value) setValue(next)
  }
  const { getItemProps } = useRovingIndex({
    count: options.length,
    activeIndex,
    onActiveIndexChange: (index) => {
      const option = options[index]
      if (option) select(option.value)
    },
  })

  return (
    <div
      ref={ref}
      role="radiogroup"
      className={cn(
        'inline-flex items-center rounded-full bg-[var(--mt-bg-subtle)] p-0.5 border border-[var(--mt-border-subtle)]',
        className,
      )}
      {...props}
    >
      {options.map((opt, index) => {
        const active = index === activeIndex
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            {...getItemProps(index)}
            onClick={() => select(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full font-medium transition-all duration-150 cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mt-border-strong)]',
              pads[size],
              active
                ? 'bg-[var(--mt-bg-surface)] text-[var(--mt-text-primary)] shadow-xs border border-[var(--mt-border-default)]'
                : 'text-[var(--mt-text-tertiary)] hover:text-[var(--mt-text-primary)] border border-transparent',
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export const SegmentedControl = forwardRef(SegmentedControlInner) as <T extends string>(
  props: SegmentedControlProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement | null
