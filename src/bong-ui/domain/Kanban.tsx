import { useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react'
import { BongIcon } from '../components/Icon'
import { cx } from '../hooks'
import { useBong } from '../provider/BongProvider'

export interface KanbanColumn { key: string; title: string; /** Giới hạn số thẻ (WIP) */ limit?: number }
export interface KanbanItem { id: string; column: string; title: string }
export interface KanbanProps<T extends KanbanItem> {
  columns: KanbanColumn[]
  items: T[]
  /** Kéo thả / bàn phím → vị trí mới (cột, chỉ số trong cột) */
  onMove?: (id: string, toColumn: string, index: number) => void
  renderCard?: (item: T) => ReactNode
  onCardClick?: (item: T) => void
  className?: string
}

/**
 * Bảng Kanban theo trạng thái. Kéo thả bằng chuột, hoặc bàn phím:
 * Space nhấc thẻ → ← → đổi cột, ↑ ↓ đổi vị trí → Space thả / Esc huỷ.
 */
export function BongKanban<T extends KanbanItem>({ columns, items, onMove, renderCard, onCardClick, className }: KanbanProps<T>) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<{ col: string; index: number } | null>(null)
  const [lifted, setLifted] = useState<{ id: string; col: string; index: number; from: { col: string; index: number } } | null>(null)
  const [msg, setMsg] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const inCol = (k: string) => items.filter((i) => i.column === k)
  const colTitle = (k: string) => columns.find((c) => c.key === k)?.title ?? k
  const focusCard = (id: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)?.focus())

  const drop = (e: DragEvent, col: string) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain') || dragId
    if (id && over) onMove?.(id, col, over.index)
    setDragId(null)
    setOver(null)
  }
  const dragOverCard = (e: DragEvent, col: string, index: number) => {
    e.preventDefault()
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setOver({ col, index: e.clientY > r.top + r.height / 2 ? index + 1 : index })
  }
  const keyCard = (e: KeyboardEvent, item: T, at: number) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (!lifted) {
        if (e.key === 'Enter' && onCardClick) return onCardClick(item)
        setLifted({ id: item.id, col: item.column, index: at, from: { col: item.column, index: at } })
        setMsg(en ? `Picked up ${item.title}. Use arrow keys to move, Space to drop, Escape to cancel.` : `Đã nhấc “${item.title}”. Dùng phím mũi tên để di chuyển, Space để thả, Esc để huỷ.`)
      } else {
        onMove?.(lifted.id, lifted.col, lifted.index)
        setMsg(en ? `Dropped in ${colTitle(lifted.col)}, position ${lifted.index + 1}.` : `Đã thả vào “${colTitle(lifted.col)}”, vị trí ${lifted.index + 1}.`)
        setLifted(null)
        focusCard(item.id)
      }
      return
    }
    if (!lifted) return
    if (e.key === 'Escape') {
      e.preventDefault()
      setLifted(null)
      setMsg(en ? 'Move cancelled.' : 'Đã huỷ di chuyển.')
      return
    }
    const ci = columns.findIndex((c) => c.key === lifted.col)
    let { col, index } = lifted
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
      const d = (e.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
      const next = columns[ci + d]
      if (!next) return
      col = next.key
      index = Math.min(index, inCol(col).filter((i) => i.id !== lifted.id).length)
    } else if (e.key === 'ArrowDown') index = Math.min(inCol(col).filter((i) => i.id !== lifted.id).length, index + 1)
    else if (e.key === 'ArrowUp') index = Math.max(0, index - 1)
    else return
    e.preventDefault()
    setLifted({ ...lifted, col, index })
    setMsg(en ? `${colTitle(col)}, position ${index + 1}` : `“${colTitle(col)}”, vị trí ${index + 1}`)
  }

  return (
    <div ref={root} className={cx('flex gap-3 overflow-x-auto pb-2 font-sans text-fg bong-scroll', className)} aria-roledescription={en ? 'Kanban board' : 'bảng Kanban'}>
      <div role="status" aria-live="assertive" className="sr-only">{msg}</div>
      {columns.map((c) => {
        const list = inCol(c.key)
        const count = list.length + (lifted && lifted.col === c.key && lifted.from.col !== c.key ? 1 : 0)
        const overLimit = c.limit !== undefined && count > c.limit
        const ghostAt = lifted && lifted.col === c.key ? lifted.index : over && over.col === c.key ? over.index : -1
        const shown = list.filter((i) => !(lifted && i.id === lifted.id))
        return (
          <section
            key={c.key}
            aria-label={`${c.title} (${list.length}${c.limit ? `/${c.limit}` : ''})`}
            onDragOver={(e) => (e.preventDefault(), (!over || over.col !== c.key) && setOver({ col: c.key, index: list.length }))}
            onDrop={(e) => drop(e, c.key)}
            className={cx('flex min-w-56 flex-1 basis-0 flex-col rounded-lg border bg-surface-2', overLimit ? 'border-warning' : 'border-stroke-2', over?.col === c.key && 'bg-brand-subtle')}
          >
            <header className="flex items-center gap-2 px-3 py-2">
              <h3 className="m-0 flex-1 text-300 font-semibold">{c.title}</h3>
              <span className={cx('rounded-full px-2 text-200 font-semibold tabular-nums', overLimit ? 'bg-warning-bg text-warning' : 'bg-surface-4 text-fg-2')}>
                {list.length}{c.limit !== undefined && `/${c.limit}`}
              </span>
              {overLimit && <BongIcon name="warning" size={14} className="text-warning" aria-label={en ? 'Over WIP limit' : 'Vượt giới hạn WIP'} />}
            </header>
            <ul className="m-0 flex min-h-16 list-none flex-col gap-2 px-2 pb-2">
              {(() => {
                // thẻ đang nhấc bằng bàn phím được chèn đúng vị trí đích để xem trước
                const display: { it: T; ghost: boolean }[] = shown.map((it) => ({ it, ghost: false }))
                if (lifted && lifted.col === c.key) display.splice(Math.min(lifted.index, display.length), 0, { it: items.find((i) => i.id === lifted.id) as T, ghost: true })
                return display.map(({ it, ghost }, k) => (
                  <li key={it.id} className="flex flex-col gap-2">
                    {!lifted && ghostAt === k && <span aria-hidden className="h-1 rounded-full bg-brand" />}
                    <div
                      data-card={it.id}
                      role="button"
                      tabIndex={0}
                      draggable={!lifted}
                      aria-pressed={ghost || undefined}
                      aria-roledescription={en ? 'draggable card' : 'thẻ kéo được'}
                      aria-describedby={`${c.key}-kb-help`}
                      ref={ghost ? (el) => el?.focus() : undefined}
                      onDragStart={(e) => (e.dataTransfer.setData('text/plain', it.id), (e.dataTransfer.effectAllowed = 'move'), setDragId(it.id))}
                      onDragEnd={() => (setDragId(null), setOver(null))}
                      onDragOver={(e) => (e.stopPropagation(), dragOverCard(e, c.key, k))}
                      onKeyDown={(e) => keyCard(e, it, ghost ? lifted!.index : list.indexOf(it))}
                      onClick={() => !lifted && onCardClick?.(it)}
                      className={cx(
                        'rounded-md bg-surface p-3 text-300 outline-none focus-visible:ring-fluent',
                        ghost ? 'rotate-1 border-2 border-brand shadow-16' : 'cursor-grab border border-stroke-2 shadow-2 hover:shadow-4 active:cursor-grabbing',
                        dragId === it.id && 'opacity-40',
                      )}
                    >
                      {renderCard ? renderCard(it) : it.title}
                    </div>
                  </li>
                ))
              })()}
              {!lifted && ghostAt >= shown.length && <li aria-hidden className="h-1 rounded-full bg-brand" />}
              {!shown.length && !(lifted && lifted.col === c.key) && <li className="grid h-16 place-items-center rounded-md border border-dashed border-stroke text-200 text-fg-3">{en ? 'Drop cards here' : 'Thả thẻ vào đây'}</li>}
            </ul>
            <span id={`${c.key}-kb-help`} className="sr-only">{en ? 'Space to pick up, arrow keys to move, Space to drop.' : 'Space để nhấc thẻ, phím mũi tên để di chuyển, Space để thả.'}</span>
          </section>
        )
      })}
    </div>
  )
}
