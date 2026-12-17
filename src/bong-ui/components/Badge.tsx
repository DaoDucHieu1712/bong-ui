import type { CSSProperties, ReactNode } from 'react'
import { tv } from './tv'
import { BongIcon } from './Icon'

/** Mỗi màu khai báo bộ biến --b-* ; appearance chọn dùng biến nào */
const COLOR: Record<string, CSSProperties> = {
  brand: { '--b-bg': 'var(--bong-brand)', '--b-fg': 'var(--bong-fg-on-brand)', '--b-tint-bg': 'var(--bong-brand-subtle)', '--b-tint-fg': 'var(--bong-brand-fg)', '--b-tint-stroke': 'var(--bong-brand-subtle-2)' } as CSSProperties,
  danger: { '--b-bg': 'var(--bong-danger)', '--b-fg': 'var(--bong-fg-on-status)', '--b-tint-bg': 'var(--bong-danger-bg)', '--b-tint-fg': 'var(--bong-danger)', '--b-tint-stroke': 'var(--bong-danger-stroke)' } as CSSProperties,
  severe: { '--b-bg': 'var(--bong-severe)', '--b-fg': 'var(--bong-fg-on-status)', '--b-tint-bg': 'var(--bong-severe-bg)', '--b-tint-fg': 'var(--bong-severe-fg)', '--b-tint-stroke': 'var(--bong-severe-stroke)' } as CSSProperties,
  warning: { '--b-bg': 'var(--bong-warning)', '--b-fg': 'var(--bong-fg-on-status)', '--b-tint-bg': 'var(--bong-warning-bg)', '--b-tint-fg': 'var(--bong-warning)', '--b-tint-stroke': 'var(--bong-warning-stroke)' } as CSSProperties,
  success: { '--b-bg': 'var(--bong-success)', '--b-fg': 'var(--bong-fg-on-status)', '--b-tint-bg': 'var(--bong-success-bg)', '--b-tint-fg': 'var(--bong-success)', '--b-tint-stroke': 'var(--bong-success-stroke)' } as CSSProperties,
  important: { '--b-bg': 'var(--bong-fg)', '--b-fg': 'var(--bong-bg)', '--b-tint-bg': 'var(--bong-fg-2)', '--b-tint-fg': 'var(--bong-bg)', '--b-tint-stroke': 'var(--bong-fg-2)' } as CSSProperties,
  informative: { '--b-bg': 'var(--bong-bg-4)', '--b-fg': 'var(--bong-fg-2)', '--b-tint-bg': 'var(--bong-bg-3)', '--b-tint-fg': 'var(--bong-fg-2)', '--b-tint-stroke': 'var(--bong-stroke-2)' } as CSSProperties,
  subtle: { '--b-bg': 'var(--bong-bg)', '--b-fg': 'var(--bong-fg)', '--b-tint-bg': 'var(--bong-bg)', '--b-tint-fg': 'var(--bong-fg-2)', '--b-tint-stroke': 'var(--bong-stroke-2)' } as CSSProperties,
}

export const badgeStyles = tv({
  base: 'inline-flex items-center justify-center gap-0.5 box-border border border-transparent font-sans font-semibold whitespace-nowrap tabular-nums align-middle',
  variants: {
    appearance: {
      filled: 'bg-(--b-bg) text-(--b-fg)',
      tint: 'bg-(--b-tint-bg) text-(--b-tint-fg) border-(--b-tint-stroke)',
      outline: 'bg-transparent text-(--b-tint-fg) border-current',
      ghost: 'bg-transparent text-(--b-tint-fg)',
    },
    size: {
      tiny: 'min-w-1.5 h-1.5 p-0 text-[4px]',
      'extra-small': 'min-w-2.5 h-2.5 px-0.5 text-[6px]',
      small: 'min-w-4 h-4 px-1 text-100',
      medium: 'min-w-5 h-5 px-1.5 text-200',
      large: 'min-w-6 h-6 px-2 text-200',
      'extra-large': 'min-w-8 h-8 px-2.5 text-300',
      dot: 'size-2 min-w-0 p-0',
    },
    shape: { circular: 'rounded-full', rounded: 'rounded', square: 'rounded-none' },
    neutralOutline: { true: 'border-stroke' },
  },
})

export interface BadgeProps {
  appearance?: 'filled' | 'tint' | 'outline' | 'ghost'
  color?: 'brand' | 'danger' | 'important' | 'informative' | 'severe' | 'subtle' | 'success' | 'warning'
  size?: 'tiny' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large'
  shape?: 'rounded' | 'circular' | 'square'
  icon?: string
  /** Dạng số đếm; vượt max thành “max+” */
  count?: number
  max?: number
  hideZero?: boolean
  dot?: boolean
  className?: string
  style?: CSSProperties
  title?: string
  children?: ReactNode
}

export function BongBadge({ appearance = 'filled', color = 'brand', size = 'medium', shape = 'circular', icon, count, max = 99, hideZero = true, dot, className, style, title, children }: BadgeProps) {
  if (count !== undefined && count === 0 && hideZero) return null
  const text = count === undefined ? null : count > max ? `${max}+` : String(count)
  return (
    <span
      title={title}
      className={badgeStyles({ appearance, size: dot ? 'dot' : size, shape, neutralOutline: appearance === 'outline' && (color === 'informative' || color === 'subtle'), className })}
      style={{ ...COLOR[color], ...style }}
    >
      {!dot && (
        <>
          {icon && <BongIcon name={icon} size={size === 'large' || size === 'extra-large' ? 16 : 12} strokeWidth={2} />}
          {children ?? text}
        </>
      )}
    </span>
  )
}
