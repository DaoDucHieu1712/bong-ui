import type { MouseEvent } from 'react'
import { cx } from '../hooks'
import { BongIcon } from './Icon'

export interface BreadcrumbItem { key?: string | number; label: string; href?: string; icon?: string; disabled?: boolean }
export interface BreadcrumbProps {
  items: BreadcrumbItem[]
  size?: 'small' | 'medium' | 'large'
  onNavigate?: (item: BreadcrumbItem, index: number, e: MouseEvent) => void
  className?: string
}
const SIZE = { small: 'h-6 px-1 text-200', medium: 'h-8 px-1.5 text-300', large: 'h-10 px-2 text-500' }

export function BongBreadcrumb({ items, size = 'medium', onNavigate, className }: BreadcrumbProps) {
  const item = cx('inline-flex items-center gap-1 rounded whitespace-nowrap no-underline', SIZE[size])
  return (
    <nav aria-label="Breadcrumb" className={cx('font-sans', className)}>
      <ol className="m-0 flex list-none flex-wrap items-center p-0">
        {items.map((it, i) => {
          const last = i === items.length - 1
          return (
            <li key={it.key ?? i} className="inline-flex items-center">
              {last ? (
                <span aria-current="page" className={cx(item, 'font-semibold text-fg')}>
                  {it.icon && <BongIcon name={it.icon} size={16} />}
                  {it.label}
                </span>
              ) : (
                <a
                  href={it.href ?? '#'}
                  className={cx(item, 'text-fg-2 hover:bg-hover hover:text-fg focus-visible:ring-fluent', it.disabled && 'pointer-events-none text-fg-disabled')}
                  onClick={(e) => {
                    if (!it.href) e.preventDefault()
                    onNavigate?.(it, i, e)
                  }}
                >
                  {it.icon && <BongIcon name={it.icon} size={16} />}
                  {it.label}
                </a>
              )}
              {!last && <BongIcon name="chevron-right" size={12} className="mx-0.5 text-fg-3" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
