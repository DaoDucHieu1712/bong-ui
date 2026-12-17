import { useT } from '../provider/BongProvider'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent, ReactNode } from 'react'
import { tv } from './tv'
import { BongIcon } from './Icon'

export const tagStyles = tv({
  slots: {
    root: 'inline-flex items-center gap-1 box-border border border-transparent font-sans text-fg whitespace-nowrap align-middle',
    icon: 'text-fg-3',
    dismiss: 'grid place-items-center p-0 border-0 rounded bg-transparent text-inherit cursor-pointer hover:bg-black/8 hover:text-brand-fg focus-visible:ring-fluent',
  },
  variants: {
    appearance: { filled: { root: 'bg-surface-3' }, outline: { root: 'bg-surface border-stroke' }, brand: { root: 'bg-brand-subtle text-brand-fg', icon: 'text-brand-fg' } },
    size: {
      medium: { root: 'h-8 ps-2 text-300', dismiss: 'size-5' },
      small: { root: 'h-6 ps-1.5 text-200', dismiss: 'size-4' },
      'extra-small': { root: 'h-5 ps-[5px] text-200', dismiss: 'size-4' },
    },
    dismissible: { true: {}, false: {} },
    shape: { rounded: { root: 'rounded' }, circular: { root: 'rounded-full' } },
    clickable: { true: { root: 'cursor-pointer hover:bg-pressed focus-visible:ring-fluent' } },
    selected: { true: { root: 'bg-brand text-fg-on-brand border-transparent hover:bg-brand-hover', icon: 'text-fg-on-brand', dismiss: 'hover:bg-fg-on-brand/20 hover:text-fg-on-brand' } },
    disabled: { true: { root: 'bg-disabled text-fg-disabled border-stroke-disabled cursor-not-allowed hover:bg-disabled', icon: 'text-fg-disabled', dismiss: 'text-fg-disabled cursor-not-allowed' } },
  },
  compoundVariants: [
    { size: 'medium', dismissible: true, class: { root: 'pe-1' } },
    { size: 'medium', dismissible: false, class: { root: 'pe-2' } },
    { size: ['small', 'extra-small'], dismissible: true, class: { root: 'pe-0.5' } },
    { size: ['small', 'extra-small'], dismissible: false, class: { root: 'pe-1.5' } },
    { appearance: 'outline', clickable: true, selected: false, class: { root: 'hover:bg-hover' } },
  ],
})

export interface TagProps {
  appearance?: 'filled' | 'outline' | 'brand'
  size?: 'extra-small' | 'small' | 'medium'
  shape?: 'rounded' | 'circular'
  icon?: string
  dismissible?: boolean
  disabled?: boolean
  selected?: boolean
  /** Bấm được như nút chọn (filter chip) */
  clickable?: boolean
  onDismiss?: () => void
  onClick?: (e: MouseEvent | ReactKeyboardEvent) => void
  className?: string
  title?: string
  children?: ReactNode
}

export function BongTag({ appearance = 'filled', size = 'medium', shape = 'rounded', icon, dismissible = false, disabled = false, selected = false, clickable = false, onDismiss, onClick, className, title, children }: TagProps) {
  const tr = useT()
  const s = tagStyles({ appearance, size, shape, dismissible, clickable, selected, disabled })
  // Bấm được + có nút xoá: không lồng nút trong nút — phần nhãn là nút, nút xoá đứng cạnh
  const split = clickable && dismissible
  const btn = (on: boolean) =>
    on
      ? {
          role: 'button' as const,
          tabIndex: disabled ? undefined : 0,
          'aria-pressed': selected,
          'aria-disabled': disabled || undefined,
          onKeyDown: (e: ReactKeyboardEvent) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault()
              onClick?.(e)
            }
          },
        }
      : {}
  return (
    <span title={title} aria-disabled={disabled || undefined} className={s.root({ className })} {...btn(clickable && !split)} onClick={(e) => !disabled && onClick?.(e)}>
      {split ? (
        <span {...btn(true)} className="inline-flex items-center gap-[inherit] rounded-sm outline-none focus-visible:ring-fluent">
          {icon && <BongIcon name={icon} size={size === 'medium' ? 20 : 16} className={s.icon()} />}
          <span>{children}</span>
        </span>
      ) : (
        <>
          {icon && <BongIcon name={icon} size={size === 'medium' ? 20 : 16} className={s.icon()} />}
          <span>{children}</span>
        </>
      )}
      {dismissible && (
        <button
          type="button"
          className={s.dismiss()}
          aria-label={tr('remove')}
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation()
            onDismiss?.()
          }}
        >
          <BongIcon name="dismiss" size={size === 'medium' ? 14 : 12} strokeWidth={2} />
        </button>
      )}
    </span>
  )
}
