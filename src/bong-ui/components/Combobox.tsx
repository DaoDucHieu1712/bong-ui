import { useT } from '../provider/BongProvider'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { norm } from '../core/filtering'
import { useClickOutside, useField } from '../hooks'
import { BongIcon } from './Icon'
import { BongListboxPopup, type ListItem } from './Listbox'
import type { SelectOption } from './Select'
import { controlStyles, optionStyles } from './styles'

export type ComboboxLoader = (query: string, signal: AbortSignal) => Promise<SelectOption[]>

export interface ComboboxProps {
  /** Chữ trong ô (cho phép nhập tự do) */
  value?: string | null
  onChange?: (text: string) => void
  /** Chọn 1 gợi ý */
  onSelect?: (option: SelectOption) => void
  /** Danh sách cố định (lọc không dấu) hoặc hàm tải từ server (tự huỷ request cũ) */
  options?: SelectOption[] | ComboboxLoader
  /** Số ký tự tối thiểu trước khi gợi ý (mặc định: 0 nếu danh sách cố định, 1 nếu tải server) */
  minChars?: number
  debounce?: number
  /** false: chỉ nhận giá trị trong danh sách — rời ô mà không chọn sẽ trả về chữ cũ */
  freeSolo?: boolean
  /** Cho phép thêm mục mới: hiện dòng “Thêm …” */
  onCreate?: (text: string) => void
  createLabel?: (text: string) => string
  placeholder?: string
  icon?: string
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  disabled?: boolean
  invalid?: boolean
  clearable?: boolean
  emptyText?: ReactNode
  className?: string
  id?: string
  'aria-label'?: string
}

const toItem = (o: SelectOption, i: number): ListItem => ({ key: `${i}:${String(o.value)}`, label: o.label, description: o.description, icon: o.icon, disabled: o.disabled, group: o.group })

/** Ô nhập có gợi ý (autocomplete): gõ tự do + chọn từ danh sách cố định hoặc tải từ server */
export function BongCombobox({
  value, onChange, onSelect, options = [], minChars, debounce = 250, freeSolo = true, onCreate, createLabel,
  placeholder, icon = 'search', size: sizeProp, appearance = 'outline', disabled, invalid, clearable = true, emptyText, className, id, 'aria-label': ariaLabel,
}: ComboboxProps) {
  const tr = useT()
  const field = useField()
  const listId = useId()
  const root = useRef<HTMLSpanElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(value ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [loading, setLoading] = useState(false)
  const [remote, setRemote] = useState<SelectOption[]>([])
  const committed = useRef(value ?? '')
  const async = typeof options === 'function'
  const min = minChars ?? (async ? 1 : 0)
  useEffect(() => {
    setText(value ?? '')
    committed.current = value ?? ''
  }, [value])

  // tải gợi ý từ server: debounce + huỷ request cũ
  useEffect(() => {
    if (!async || !open || text.trim().length < min) {
      setLoading(false)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    const t = setTimeout(() => {
      ;(options as ComboboxLoader)(text.trim(), ctrl.signal)
        .then((r) => {
          if (ctrl.signal.aborted) return
          setRemote(r)
          setActive(r.length ? 0 : -1)
        })
        .catch(() => !ctrl.signal.aborted && setRemote([]))
        .finally(() => !ctrl.signal.aborted && setLoading(false))
    }, debounce)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [text, open, async])

  const q = norm(text.trim())
  const list: SelectOption[] = async ? remote : (options as SelectOption[]).filter((o) => !q || norm(`${o.label} ${o.description ?? ''}`).includes(q))
  const exact = list.some((o) => norm(o.label) === q)
  const canCreate = !!onCreate && !!text.trim() && !exact && !loading
  const show = open && text.trim().length >= min
  const items = list.map(toItem)
  const total = items.length + (canCreate ? 1 : 0)

  const commit = (t: string) => {
    committed.current = t
    setText(t)
    onChange?.(t)
  }
  const pick = (i: number) => {
    if (i === items.length && canCreate) {
      onCreate!(text.trim())
      commit(text.trim())
    } else if (list[i] && !list[i].disabled) {
      commit(list[i].label)
      onSelect?.(list[i])
    }
    setOpen(false)
  }
  const close = () => {
    setOpen(false)
    // không cho nhập tự do → trả về giá trị đã chọn gần nhất
    if (!freeSolo && text !== committed.current) setText(committed.current)
  }
  useClickOutside([root, listRef], close, open)

  const s = controlStyles({ size: sizeProp ?? field?.size ?? 'medium', appearance, invalid: !!invalid || !!field?.invalid, disabled: !!disabled, open: show })
  return (
    <span ref={root} className={s.root({ className })}>
      {icon && <span className={s.slot()}><BongIcon name={icon} size={sizeProp === 'small' ? 16 : 20} /></span>}
      <input
        ref={input}
        id={id ?? field?.id}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={show}
        aria-controls={show ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${listId}-opt-${active}` : undefined}
        aria-invalid={invalid || field?.invalid || undefined}
        aria-describedby={field?.describedBy}
        autoComplete="off"
        className={s.input()}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
          setActive(-1)
          if (freeSolo) onChange?.(e.target.value)
        }}
        onFocus={() => !async && setOpen(true)}
        onBlur={(e) => !root.current?.contains(e.relatedTarget as Node) && close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (!open) return setOpen(true)
            if (!total) return
            const d = e.key === 'ArrowDown' ? 1 : -1
            setActive((a) => (a + d + total) % total)
          } else if (e.key === 'Enter' && show && active >= 0) {
            e.preventDefault()
            pick(active)
          } else if (e.key === 'Escape') {
            if (show) {
              e.preventDefault()
              e.stopPropagation()
              close()
            } else if (text) commit('')
          } else if (e.key === 'Tab') close()
        }}
      />
      {clearable && text && !disabled && (
        <button type="button" tabIndex={-1} aria-label={tr('clear')} className={s.btn()} onClick={() => (commit(''), input.current?.focus(), setOpen(!async))}>
          <BongIcon name="dismiss" size={14} strokeWidth={2} />
        </button>
      )}
      <BongListboxPopup
        ref={listRef}
        id={listId}
        anchor={root}
        open={show}
        items={items}
        active={active}
        onActive={setActive}
        onPick={(_, i) => pick(i)}
        query={text}
        loading={loading}
        emptyText={emptyText}
        footer={
          canCreate ? (
            <div id={`${listId}-opt-${items.length}`} role="option" aria-selected={false} data-index={items.length} className={optionStyles({ active: active === items.length, className: 'text-brand-fg' })} onClick={() => pick(items.length)} onMouseEnter={() => setActive(items.length)}>
              <BongIcon name="add" size={16} /> {createLabel ? createLabel(text.trim()) : tr('createOption', text.trim())}
            </div>
          ) : undefined
        }
      />
    </span>
  )
}
