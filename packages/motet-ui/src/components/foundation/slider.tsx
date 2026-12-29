'use client'

import { forwardRef, type HTMLAttributes, type KeyboardEvent } from 'react'
import { cn } from '../../lib/utils'
import { useControllableState } from '../../lib/use-controllable-state'

export interface SliderMark {
  value: number
  label: string
}

export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Accessible name for the range input, shown as the on-screen label. */
  label?: string
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  onChange?: (value: number) => void
  /** Formats the readout and supplies `aria-valuetext`. */
  formatValue?: (value: number) => string
  /** Disables the native range input and dims the whole control. */
  disabled?: boolean
  /** Decorative tick markers on the track and labels below it, from `min` to `max`. */
  marks?: readonly SliderMark[]
}

function decimalsOf(n: number): number {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot === -1 ? 0 : s.length - dot - 1
}

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    label,
    value: valueProp,
    defaultValue,
    min = 0,
    max = 100,
    step = 1,
    onChange,
    formatValue,
    disabled = false,
    marks,
    className,
    ...props
  },
  ref,
) {
  const [value, setValue] = useControllableState<number>({
    value: valueProp,
    defaultValue: defaultValue ?? min,
    onChange,
  })

  const span = max - min
  const percent = span > 0 ? Math.max(0, Math.min(100, ((value - min) / span) * 100)) : 0
  const text = formatValue ? formatValue(value) : step < 1 ? value.toFixed(2) : String(value)

  const commit = (raw: number) => {
    if (disabled) return
    const digits = Math.max(decimalsOf(step), decimalsOf(value), decimalsOf(min))
    const next = Number(Math.max(min, Math.min(max, raw)).toFixed(digits))
    if (next !== value) setValue(next)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return
    let next: number
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = value - step
        break
      case 'ArrowRight':
      case 'ArrowUp':
        next = value + step
        break
      case 'PageDown':
        next = value - step * 10
        break
      case 'PageUp':
        next = value + step * 10
        break
      case 'Home':
        next = min
        break
      case 'End':
        next = max
        break
      default:
        return
    }
    event.preventDefault()
    commit(next)
  }

  return (
    <div
      ref={ref}
      className={cn('flex flex-col gap-2 w-full', disabled && 'opacity-50', className)}
      {...props}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--mt-text-secondary)]">{label}</span>
        <span className="font-mono text-[12px] text-[var(--mt-text-primary)] bg-[var(--mt-bg-subtle)] border border-[var(--mt-border-subtle)] rounded-md px-1.5 py-0.5">
          {text}
        </span>
      </div>
      <div className="relative flex items-center h-5">
        <div className="h-1 w-full rounded-full bg-[var(--mt-bg-subtle)] overflow-hidden">
          <div
            className="h-full bg-[var(--mt-accent-solid)] rounded-full transition-[width] duration-75"
            style={{ width: `${percent}%` }}
          />
        </div>
        {marks && marks.length > 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {marks.map((mark) => {
              const markPercent = span > 0 ? ((mark.value - min) / span) * 100 : 0
              const reached = !disabled && mark.value <= value
              return (
                <span
                  key={mark.value}
                  data-mt-slider-tick
                  style={{ left: `${markPercent}%` }}
                  className={cn(
                    'absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors',
                    reached
                      ? 'border-[var(--mt-bg-canvas)] bg-[var(--mt-accent-solid)]'
                      : 'border-[var(--mt-border-default)] bg-[var(--mt-bg-subtle)]',
                  )}
                />
              )
            })}
          </div>
        )}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-label={label}
          aria-valuetext={formatValue ? text : undefined}
          onChange={(event) => commit(parseFloat(event.target.value))}
          onKeyDown={onKeyDown}
          className="peer absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-3.5 w-3.5 -ml-1.5 rounded-full bg-[var(--mt-accent-solid)] border-2 border-[var(--mt-bg-canvas)] shadow-sm transition-[left] duration-75 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--mt-border-strong)]"
          style={{ left: `${percent}%` }}
        />
      </div>
      {marks && marks.length > 0 && (
        <div aria-hidden="true" className="relative h-4 w-full text-[10px] font-medium text-[var(--mt-text-tertiary)]">
          {marks.map((mark, index) => {
            const markPercent = span > 0 ? ((mark.value - min) / span) * 100 : 0
            const align = index === 0 ? '' : index === marks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'
            return (
              <span
                key={mark.value}
                style={{ left: `${markPercent}%` }}
                className={cn(
                  'absolute top-0 whitespace-nowrap transition-colors',
                  align,
                  !disabled && mark.value === value && 'text-[var(--mt-text-primary)]',
                )}
              >
                {mark.label}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
})
