import { useEffect, useId, useRef, useState } from 'react'
import { useField } from '../hooks'
import { useBong } from '../provider/BongProvider'
import { BongAvatar } from './Avatar'
import { BongIcon } from './Icon'
import { BongListboxPopup, type ListItem } from './Listbox'
import { cn } from './tv'

export interface Person { id: string; name: string; email?: string; title?: string; presence?: 'available' | 'busy' | 'away' | 'offline' }
export interface PeoplePickerProps {
  value: Person[]
  onChange: (v: Person[]) => void
  /** Mảng cố định, hoặc tìm trên server (debounce 250ms, huỷ request cũ) */
  search: Person[] | ((q: string, signal: AbortSignal) => Promise<Person[]>)
  /** Gợi ý khi chưa gõ (vd. người hay chọn) */
  suggestions?: Person[]
  multiple?: boolean
  max?: number
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  onBlur?: () => void
  id?: string
  'aria-label'?: string
  className?: string
}
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

/** Chọn người (một / nhiều): chip có avatar, tìm theo tên / email không dấu, Backspace xoá người cuối */
export function BongPeoplePicker({ value, onChange, search, suggestions, multiple = true, max, placeholder, disabled, invalid, onBlur, id: idProp, className, ...aria }: PeoplePickerProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const field = useField()
  const id = idProp ?? field?.id
  const listId = useId()
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Person[]>([])
  const [active, setActive] = useState(0)
  const [loading, setLoading] = useState(false)
  const full = max !== undefined && value.length >= max
  useEffect(() => {
    if (!open) return
    const taken = new Set(value.map((v) => v.id))
    if (!q.trim()) {
      setItems((suggestions ?? (Array.isArray(search) ? search : [])).filter((p) => !taken.has(p.id)).slice(0, 8))
      setActive(0)
      return
    }
    if (Array.isArray(search)) {
      const f = fold(q.trim())
      setItems(search.filter((p) => !taken.has(p.id) && (fold(p.name).includes(f) || fold(p.email ?? '').includes(f))).slice(0, 8))
      setActive(0)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    const t = setTimeout(() => {
      search(q.trim(), ctrl.signal)
        .then((r) => (setItems(r.filter((p) => !taken.has(p.id)).slice(0, 8)), setActive(0)))
        .catch(() => {})
        .finally(() => !ctrl.signal.aborted && setLoading(false))
    }, 250)
    return () => (ctrl.abort(), clearTimeout(t))
  }, [q, open, value, search, suggestions])
  const add = (p: Person) => {
    onChange(multiple ? [...value, p] : [p])
    setQ('')
    if (!multiple) setOpen(false)
    input.current?.focus()
  }
  const remove = (pid: string) => {
    onChange(value.filter((v) => v.id !== pid))
    input.current?.focus()
  }
  const list: ListItem[] = items.map((p) => ({ key: p.id, label: p.name, description: [p.title, p.email].filter(Boolean).join(' · '), icon: 'person' }))
  const showList = open && !full && (list.length > 0 || loading || !!q.trim())
  return (
    <div
      ref={box}
      onClick={() => input.current?.focus()}
      className={cn(
        'flex min-h-ctl-md w-full cursor-text flex-wrap items-center gap-1 rounded-md border border-stroke bg-surface px-1.5 py-[3px] font-sans text-300 text-fg hover:border-stroke-hover focus-within:border-brand focus-within:shadow-[inset_0_-1px_0_var(--bong-brand)]',
        invalid && 'border-danger hover:border-danger focus-within:border-danger',
        disabled && 'pointer-events-none border-stroke-disabled bg-surface-2 text-fg-disabled',
        className,
      )}
    >
      {value.map((p) => (
        <span key={p.id} className="inline-flex h-6 items-center gap-1 rounded-full bg-surface-3 ps-0.5 pe-1 text-200">
          <BongAvatar name={p.name} size={20} presence={p.presence as any} />
          <span className="max-w-40 truncate">{p.name}</span>
          {!disabled && (
            <button type="button" tabIndex={-1} aria-label={(en ? 'Remove ' : 'Bỏ ') + p.name} onClick={(e) => (e.stopPropagation(), remove(p.id))} className="grid size-4 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-fg-3 hover:bg-hover hover:text-fg">
              <BongIcon name="dismiss" size={10} />
            </button>
          )}
        </span>
      ))}
      <input
        ref={input}
        id={id}
        value={q}
        disabled={disabled}
        readOnly={full}
        placeholder={full ? '' : value.length && !multiple ? '' : placeholder ?? (en ? 'Search people…' : 'Tìm theo tên hoặc email…')}
        role="combobox"
        aria-label={aria['aria-label']}
        aria-describedby={[field?.describedBy, `${listId}-sel`].filter(Boolean).join(' ')}
        aria-invalid={invalid || field?.invalid || undefined}
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList && list[active] ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => (setOpen(false), onBlur?.()), 120)}
        onChange={(e) => (setQ(e.target.value), setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setOpen(true), setActive((a) => Math.min(list.length - 1, a + 1)))
          else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(0, a - 1)))
          else if (e.key === 'Enter' && showList && items[active]) (e.preventDefault(), add(items[active]))
          else if (e.key === 'Escape' && showList) (e.preventDefault(), e.stopPropagation(), setOpen(false))
          else if (e.key === 'Backspace' && !q && value.length) remove(value[value.length - 1].id)
        }}
        className="h-6 min-w-24 flex-1 border-0 bg-transparent px-1 font-sans text-300 text-fg outline-none placeholder:text-fg-4"
      />
      <span id={`${listId}-sel`} className="sr-only">
        {value.length ? (en ? 'Selected: ' : 'Đã chọn: ') + value.map((v) => v.name).join(', ') : ''}
        {full ? (en ? `. Maximum ${max} reached` : `. Đã đủ tối đa ${max} người`) : ''}
      </span>
      <BongListboxPopup id={listId} anchor={box} open={showList} items={list} active={active} onActive={setActive} onPick={(_, i) => add(items[i])} query={q} loading={loading} emptyText={en ? 'No one found' : 'Không tìm thấy người phù hợp'} />
    </div>
  )
}
