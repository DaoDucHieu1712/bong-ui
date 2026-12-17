import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { tv } from './tv'

export const cardStyles = tv({
  slots: {
    root: 'flex flex-col min-w-0 box-border border border-transparent font-sans text-fg',
    title: 'font-semibold',
    body: 'text-300 min-w-0',
  },
  variants: {
    size: {
      small: { root: 'gap-2 p-2 rounded', title: 'text-300' },
      medium: { root: 'gap-3 p-3 rounded-lg', title: 'text-300' },
      large: { root: 'gap-4 p-4 rounded-lg', title: 'text-400' },
    },
    appearance: {
      filled: { root: 'bg-surface shadow-4' },
      'filled-alternative': { root: 'bg-surface-2 shadow-4' },
      outline: { root: 'bg-transparent border-stroke' },
      subtle: { root: 'bg-transparent' },
    },
    interactive: { true: { root: 'cursor-pointer transition-[box-shadow,background-color] duration-100 focus-visible:ring-fluent' } },
    selected: { true: { root: 'border-brand shadow-[inset_0_0_0_1px_var(--bong-brand)]' } },
    flush: { true: {} },
  },
  compoundVariants: [
    { interactive: true, appearance: 'filled', class: { root: 'hover:shadow-8' } },
    { interactive: true, appearance: ['outline', 'subtle'], class: { root: 'hover:bg-hover' } },
    { flush: true, size: 'small', class: { body: '-mx-2' } },
    { flush: true, size: 'medium', class: { body: '-mx-3' } },
    { flush: true, size: 'large', class: { body: '-mx-4' } },
  ],
})

export interface CardProps {
  title?: ReactNode
  subtitle?: ReactNode
  appearance?: 'filled' | 'filled-alternative' | 'outline' | 'subtle'
  size?: 'small' | 'medium' | 'large'
  /** Hover / bấm được như một item */
  interactive?: boolean
  selected?: boolean
  /** Bỏ padding ngang phần thân (vd: chứa bảng) */
  flush?: boolean
  /** Thay cả phần tiêu đề */
  header?: ReactNode
  media?: ReactNode
  actions?: ReactNode
  footer?: ReactNode
  onClick?: (e: MouseEvent | KeyboardEvent) => void
  className?: string
  children?: ReactNode
}

export function BongCard({ title, subtitle, appearance = 'filled', size = 'medium', interactive, selected, flush, header, media, actions, footer, onClick, className, children }: CardProps) {
  const s = cardStyles({ appearance, size, interactive: !!interactive, selected: !!selected, flush: !!flush })
  return (
    <section
      className={s.root({ className })}
      tabIndex={interactive ? 0 : undefined}
      onClick={(e) => interactive && onClick?.(e)}
      onKeyDown={(e) => interactive && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick?.(e))}
    >
      {(title || subtitle || header || actions || media) && (
        <header className="flex items-center gap-3">
          {media}
          <div className="min-w-0 flex-1">
            {header ?? (
              <>
                {title && <div className={s.title()}>{title}</div>}
                {subtitle && <div className="text-200 text-fg-3">{subtitle}</div>}
              </>
            )}
          </div>
          {actions && <div className="flex items-center gap-1">{actions}</div>}
        </header>
      )}
      {children != null && <div className={s.body()}>{children}</div>}
      {footer && <footer className="flex items-center gap-2">{footer}</footer>}
    </section>
  )
}
