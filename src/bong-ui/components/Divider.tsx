import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../hooks'

export interface DividerProps {
  vertical?: boolean
  align?: 'start' | 'center' | 'end'
  appearance?: 'default' | 'subtle' | 'strong' | 'brand'
  inset?: boolean
  className?: string
  children?: ReactNode
}
const COLOR = { default: 'var(--bong-stroke-2)', subtle: 'var(--bong-stroke-3)', strong: 'var(--bong-stroke)', brand: 'var(--bong-brand)' }

export function BongDivider({ vertical, align = 'center', appearance = 'default', inset, className, children }: DividerProps) {
  const text = children != null && children !== ''
  return (
    <div
      role="separator"
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      style={{ '--d': COLOR[appearance] } as CSSProperties}
      className={cx(
        'flex items-center font-sans text-200',
        appearance === 'brand' ? 'text-brand-fg' : 'text-fg-2',
        "before:content-[''] before:flex-1 after:content-[''] after:flex-1",
        vertical
          ? cx('flex-col self-stretch min-h-5 before:border-s before:border-(--d) after:border-s after:border-(--d)', text && 'gap-1')
          : cx('grow min-h-px before:border-t before:border-(--d) after:border-t after:border-(--d)', text && 'gap-2'),
        align === 'start' && 'before:flex-[0_0_8px]',
        align === 'end' && 'after:flex-[0_0_8px]',
        inset && 'px-3',
        className,
      )}
    >
      {text && <span>{children}</span>}
    </div>
  )
}
