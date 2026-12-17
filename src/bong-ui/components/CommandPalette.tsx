import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFocusTrap, useScrollLock } from '../hooks'
import { BongPortal, useBong } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import { highlightMatch } from './Listbox'
import { cn } from './tv'

export interface Command {
  id: string
  label: string
  group?: string
  icon?: string
  /** Hiển thị phím tắt (chỉ để xem) */
  shortcut?: string
  /** Từ khoá tìm thêm (không hiện) */
  keywords?: string
  description?: string
  run: () => void
}
export interface CommandPaletteProps {
  commands: Command[]
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Mở bằng Ctrl/⌘ + K (mặc định bật) */
  hotkey?: boolean
  placeholder?: string
  /** Lưu id lệnh dùng gần đây (localStorage) để hiện đầu danh sách */
  recentKey?: string
  /** Kết quả bổ sung khi gõ (vd. tìm hồ sơ trên server) */
  extra?: (q: string) => Command[]
  footer?: ReactNode
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
/** Điểm khớp: đầu chuỗi > đầu từ > chứa > chữ cái theo thứ tự (fuzzy) */
export function commandScore(text: string, q: string): number {
  const t = fold(text)
  const f = fold(q.trim())
  if (!f) return 1
  if (t.startsWith(f)) return 100
  if (t.split(/[\s/·-]+/).some((w) => w.startsWith(f))) return 80
  if (t.includes(f)) return 60
  let i = 0
  for (const ch of t) if (ch === f[i]) i++
  return i === f.length ? 20 : 0
}

/** Bảng lệnh (Ctrl + K): tìm nhanh trang / hành động, gõ không dấu, ↑ ↓ Enter, nhớ lệnh gần đây */
export function BongCommandPalette({ commands, open: openProp, onOpenChange, hotkey = true, placeholder, recentKey, extra, footer }: CommandPaletteProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const id = useId()
  const [inner, setInner] = useState(false)
  const open = openProp ?? inner
  const setOpen = (v: boolean) => (openProp === undefined && setInner(v), onOpenChange?.(v))
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const restore = useRef<HTMLElement | null>(null)
  useScrollLock(open)
  useFocusTrap(box, open)
  useEffect(() => {
    if (!hotkey) return
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!open) restore.current = document.activeElement as HTMLElement
        setOpen(!open)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  useEffect(() => {
    if (open) (setQ(''), setActive(0))
    else restore.current?.focus?.()
  }, [open])
  const recent = useMemo<string[]>(() => {
    if (!recentKey || !open) return []
    try {
      return JSON.parse(localStorage.getItem(recentKey) ?? '[]')
    } catch {
      return []
    }
  }, [recentKey, open])
  const results = useMemo(() => {
    const all = [...commands, ...(q && extra ? extra(q) : [])]
    if (!q.trim()) {
      const rec = recent.map((r) => commands.find((c) => c.id === r)).filter(Boolean).slice(0, 5).map((c) => ({ ...c!, group: en ? 'Recent' : 'Gần đây' }))
      return [...rec, ...commands.filter((c) => !rec.some((r) => r.id === c.id))]
    }
    return all
      .map((c) => ({ c, s: Math.max(commandScore(c.label, q), commandScore(`${c.group ?? ''} ${c.keywords ?? ''}`, q) * 0.6) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 50)
      .map((x) => x.c)
  }, [commands, q, recent, extra, en])
  // nhóm giữ thứ tự xuất hiện
  const groups = useMemo(() => {
    const m = new Map<string, Command[]>()
    results.forEach((c) => m.set(c.group ?? '', [...(m.get(c.group ?? '') ?? []), c]))
    return [...m]
  }, [results])
  const flat = groups.flatMap(([, l]) => l)
  useEffect(() => listRef.current?.querySelector(`#${CSS.escape(`${id}-${active}`)}`)?.scrollIntoView({ block: 'nearest' }), [active, id])
  const run = (c: Command) => {
    setOpen(false)
    if (recentKey) {
      try {
        localStorage.setItem(recentKey, JSON.stringify([c.id, ...recent.filter((r) => r !== c.id)].slice(0, 8)))
      } catch {
        /* bỏ qua */
      }
    }
    setTimeout(c.run, 0)
  }
  if (!open) return null
  let n = -1
  return (
    <BongPortal>
      <div className="fixed inset-0 z-[1100] flex items-start justify-center bg-scrim p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
        <div ref={box} role="dialog" aria-modal="true" aria-label={en ? 'Command palette' : 'Bảng lệnh'} className="flex max-h-[70vh] w-full max-w-160 flex-col overflow-hidden rounded-xl border border-stroke-2 bg-surface font-sans text-fg shadow-64 animate-[bong-dialog-in_.15s_var(--bong-ease-decel)]">
          <div className="flex items-center gap-2 border-b border-stroke-2 px-4">
            <BongIcon name="search" size={20} className="text-fg-3" />
            <input
              autoFocus
              value={q}
              onChange={(e) => (setQ(e.target.value), setActive(0))}
              placeholder={placeholder ?? (en ? 'Type a command or search…' : 'Gõ lệnh hoặc tìm kiếm…')}
              role="combobox"
              aria-expanded
              aria-controls={`${id}-list`}
              aria-activedescendant={flat[active] ? `${id}-${active}` : undefined}
              aria-autocomplete="list"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(flat.length - 1, a + 1)))
                else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(0, a - 1)))
                else if (e.key === 'Home' && e.ctrlKey) setActive(0)
                else if (e.key === 'End' && e.ctrlKey) setActive(flat.length - 1)
                else if (e.key === 'Enter' && flat[active]) (e.preventDefault(), run(flat[active]))
                else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), setOpen(false))
              }}
              className="h-12 flex-1 border-0 bg-transparent font-sans text-400 text-fg outline-none placeholder:text-fg-4"
            />
            <kbd className="rounded border border-stroke-2 px-1.5 text-200 text-fg-3">Esc</kbd>
          </div>
          <div ref={listRef} id={`${id}-list`} role="listbox" aria-label={en ? 'Results' : 'Kết quả'} className="bong-scroll flex-1 overflow-y-auto p-2">
            {!flat.length && <div className="p-6 text-center text-300 text-fg-3">{en ? 'No matching commands' : 'Không tìm thấy lệnh phù hợp'}</div>}
            {groups.map(([g, list]) => (
              <div key={g} role="group" aria-label={g || undefined}>
                {g && <div className="px-2 pt-2 pb-1 text-200 font-semibold text-fg-3">{g}</div>}
                {list.map((c) => {
                  n++
                  const i = n
                  return (
                    <div
                      key={c.id + g}
                      id={`${id}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseMove={() => active !== i && setActive(i)}
                      onClick={() => run(c)}
                      className={cn('flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-300', i === active && 'bg-brand-subtle')}
                    >
                      <BongIcon name={(c.icon ?? 'chevron-right') as any} size={18} className={i === active ? 'text-brand-fg' : 'text-fg-3'} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{highlightMatch(c.label, q)}</span>
                        {c.description && <span className="truncate text-200 text-fg-3">{c.description}</span>}
                      </span>
                      {c.shortcut && <kbd className="rounded border border-stroke-2 px-1.5 text-200 text-fg-3">{c.shortcut}</kbd>}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 border-t border-stroke-2 bg-surface-2 px-4 py-2 text-200 text-fg-3">
            <span>↑ ↓ {en ? 'navigate' : 'di chuyển'}</span>
            <span>Enter {en ? 'run' : 'chọn'}</span>
            <span>Ctrl + K {en ? 'toggle' : 'đóng / mở'}</span>
            <span className="flex-1" />
            {footer}
          </div>
        </div>
      </div>
    </BongPortal>
  )
}
