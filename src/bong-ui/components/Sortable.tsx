import { useT } from '../provider/BongProvider'
import { useId, useRef, useState, type ReactNode } from 'react'
import { cx } from '../hooks'

/** Trạng thái kéo dùng chung giữa các list (kéo từ list này sang list khác cùng group) */
let dragCtx: { listId: string; group?: string; index: number; item: unknown; remove: (i: number) => void } | null = null

export interface SortableChange<T> { type: 'move' | 'add' | 'remove'; item: T; from: number; to: number }
export interface SortableProps<T> {
  items: T[]
  onChange?: (items: T[], change: SortableChange<T>) => void
  /** Tên field làm key, hoặc hàm */
  itemKey?: string | ((item: T) => string | number)
  renderItem: (item: T, index: number, dragging: boolean) => ReactNode
  /** Cùng group thì kéo qua lại giữa các list */
  group?: string
  direction?: 'vertical' | 'horizontal'
  /** Chỉ kéo khi nắm vào tay cầm (.bong-sortable-handle) */
  handle?: boolean
  /** Hiện sẵn tay cầm ⋮⋮ bên trái */
  showHandle?: boolean
  disabled?: boolean
  /** Không cho thả vào (chỉ kéo ra) */
  pullOnly?: boolean
  gap?: number
  empty?: ReactNode
  'aria-label'?: string
  className?: string
}

export function BongSortable<T>({
  items, onChange, itemKey = 'id', renderItem, group, direction = 'vertical', handle, showHandle, disabled, pullOnly,
  gap = 4, empty: emptyProp, 'aria-label': ariaLabel, className,
}: SortableProps<T>) {
  const tr = useT()
  const empty = emptyProp ?? tr('sortableEmpty')
  const listId = useId()
  const root = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<number | null>(null)
  const [drop, setDrop] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [announce, setAnnounce] = useState('')
  const armed = useRef(false)
  const vertical = direction === 'vertical'
  const keyOf = (it: T, i: number) => (typeof itemKey === 'function' ? itemKey(it) : ((it as any)?.[itemKey] ?? i))
  const canAccept = () => !disabled && !pullOnly && !!dragCtx && (dragCtx.listId === listId || (!!group && dragCtx.group === group))
  const end = () => {
    setDragging(null)
    setDrop(null)
    setOver(false)
    armed.current = false
    dragCtx = null
  }
  const move = (from: number, to: number) => {
    const next = items.slice()
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange?.(next, { type: 'move', item, from, to })
  }
  const removeAt = (i: number) => {
    const next = items.slice()
    const [item] = next.splice(i, 1)
    onChange?.(next, { type: 'remove', item, from: i, to: -1 })
  }
  const indicator = <div aria-hidden="true" className={cx("relative shrink-0 rounded-sm bg-brand shadow-[0_0_0_1px_var(--bong-bg)] before:content-[''] before:absolute before:size-2 before:box-border before:rounded-full before:border-2 before:border-brand before:bg-surface", vertical ? '-my-px h-0.5 before:-start-1 before:-top-[3px]' : '-mx-px w-0.5 before:-start-[3px] before:-top-1')} />
  return (
    <>
    <div
      ref={root}
      role="list"
      aria-label={ariaLabel}
      style={{ gap }}
      className={cx(
        'flex min-h-10 rounded-lg font-sans outline-2 outline-offset-2 outline-transparent outline-dashed transition-colors duration-100',
        vertical ? 'flex-col' : 'flex-row flex-wrap items-stretch',
        over && 'bg-brand-subtle outline-brand-subtle-2',
        className,
      )}
      onDragOver={(e) => {
        if (!canAccept()) return
        e.preventDefault()
        setOver(true)
        if (!items.length || e.target === e.currentTarget) setDrop((d) => d ?? items.length)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setOver(false)
          setDrop(null)
        }
      }}
      onDrop={(e) => {
        if (!canAccept() || !dragCtx) return
        e.preventDefault()
        const ctx = dragCtx
        let to = drop ?? items.length
        if (ctx.listId === listId) {
          if (to > ctx.index) to--
          if (to !== ctx.index) move(ctx.index, to)
        } else {
          ctx.remove(ctx.index)
          const next = items.slice()
          next.splice(to, 0, ctx.item as T)
          onChange?.(next, { type: 'add', item: ctx.item as T, from: ctx.index, to })
        }
        end()
      }}
    >
      {items.map((item, i) => (
        <div key={keyOf(item, i)} className="contents">
          {over && drop === i && dragging !== i && dragging !== i - 1 && indicator}
          <div
            role="listitem"
            tabIndex={0}
            data-index={i}
            data-sortable-item
            draggable={!disabled}
            aria-roledescription={tr('sortableRole')}
            aria-describedby={`${listId}-help`}
            className={cx(
              'group/si flex items-stretch rounded outline-none transition-opacity duration-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
              disabled ? 'cursor-default' : 'cursor-grab active:cursor-grabbing',
              dragging === i && 'opacity-40',
            )}
            onPointerDown={(e) => (armed.current = !handle || !!(e.target as HTMLElement).closest('.bong-sortable-handle'))}
            onDragStart={(e) => {
              if (disabled || (handle && !armed.current)) return e.preventDefault()
              dragCtx = { listId, group, index: i, item, remove: removeAt }
              setDragging(i)
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', String(keyOf(item, i)))
            }}
            onDragEnd={end}
            onDragOver={(e) => {
              if (!canAccept()) return
              e.preventDefault()
              e.stopPropagation()
              e.dataTransfer.dropEffect = 'move'
              const r = e.currentTarget.getBoundingClientRect()
              const after = vertical ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2
              setDrop(i + (after ? 1 : 0))
              setOver(true)
            }}
            onKeyDown={(e) => {
              // Alt + ↑/↓ (hoặc ←/→) để di chuyển
              if (disabled || !e.altKey) return
              let to = -1
              if (e.key === (vertical ? 'ArrowUp' : 'ArrowLeft') && i > 0) to = i - 1
              else if (e.key === (vertical ? 'ArrowDown' : 'ArrowRight') && i < items.length - 1) to = i + 1
              if (to < 0) return
              e.preventDefault()
              move(i, to)
              setAnnounce(tr('sortableMoved', to + 1, items.length))
              requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-index="${to}"]`)?.focus())
            }}
          >
            {showHandle && (
              <span aria-hidden="true" className="bong-sortable-handle grid w-5 shrink-0 cursor-grab place-items-center text-fg-4 group-hover/si:text-fg-2">
                <svg viewBox="0 0 12 16" width="10" height="14"><g fill="currentColor"><circle cx="3" cy="3" r="1.3" /><circle cx="9" cy="3" r="1.3" /><circle cx="3" cy="8" r="1.3" /><circle cx="9" cy="8" r="1.3" /><circle cx="3" cy="13" r="1.3" /><circle cx="9" cy="13" r="1.3" /></g></svg>
              </span>
            )}
            <div className="min-w-0 flex-1">{renderItem(item, i, dragging === i)}</div>
          </div>
        </div>
      ))}
      {over && drop === items.length && dragging !== items.length - 1 && indicator}
      {!items.length && <div className="grid min-h-16 flex-1 place-items-center rounded border border-dashed border-stroke text-200 text-fg-3">{empty}</div>}
    </div>
    <span id={`${listId}-help`} className="sr-only">{tr('sortableHelp')}</span>
    <span className="sr-only" aria-live="polite">{announce}</span>
    </>
  )
}
