import { useT } from '../provider/BongProvider'
import { useId, useRef, useState } from 'react'
import { norm } from '../core/filtering'
import { cx, useClickOutside, useField } from '../hooks'
import { BongIcon } from './Icon'
import { BongListboxPopup } from './Listbox'
import { controlStyles } from './styles'

export interface TagInputProps {
  value?: string[]
  onChange?: (tags: string[]) => void
  /** Ký tự tách thẻ khi gõ / dán (Enter luôn tách) */
  separators?: string[]
  placeholder?: string
  /** Số thẻ tối đa */
  max?: number
  /** Kiểm tra từng thẻ: trả về chuỗi lỗi để từ chối */
  validate?: (tag: string) => string | true | undefined
  /** Gọi khi một thẻ bị từ chối (trùng / sai / vượt max) */
  onReject?: (tag: string, reason: string) => void
  allowDuplicates?: boolean
  /** Gợi ý khi gõ (lọc không dấu) */
  suggestions?: string[]
  size?: 'small' | 'medium' | 'large'
  disabled?: boolean
  invalid?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

/** Nhập nhiều giá trị tự do thành thẻ: email nhận báo cáo, từ khoá, mã hồ sơ… */
export function BongTagInput({
  value = [], onChange, separators = [',', ';'], placeholder, max, validate, onReject, allowDuplicates = false, suggestions,
  size: sizeProp, disabled, invalid, className, id, 'aria-label': ariaLabel,
}: TagInputProps) {
  const tr = useT()
  const field = useField()
  const listId = useId()
  const root = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [armed, setArmed] = useState(false) // Backspace lần 1 đánh dấu thẻ cuối, lần 2 xoá
  const [rejected, setRejected] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const full = max !== undefined && value.length >= max

  const add = (raw: string[]): string[] => {
    const next = [...value]
    const bad: string[] = []
    for (const t of raw.map((x) => x.trim()).filter(Boolean)) {
      let reason: string | null = null
      if (max !== undefined && next.length >= max) reason = tr('tagMax', max)
      else if (!allowDuplicates && next.some((x) => norm(x) === norm(t))) reason = tr('tagDuplicate')
      else {
        const r = validate?.(t)
        if (typeof r === 'string') reason = r
      }
      if (reason) {
        bad.push(t)
        setRejected(reason)
        onReject?.(t, reason)
      } else next.push(t)
    }
    if (next.length !== value.length) onChange?.(next)
    return bad
  }
  const sepRe = new RegExp(`[${separators.map((c) => c.replace(/[\\\]^-]/g, '\\$&')).join('')}\\n\\t]`)
  const q = norm(text.trim())
  const sugg = (suggestions ?? []).filter((s) => (!q || norm(s).includes(q)) && (allowDuplicates || !value.some((v) => norm(v) === norm(s)))).slice(0, 50)
  const show = open && !!suggestions && !!text.trim() && sugg.length > 0
  useClickOutside([root, listRef], () => setOpen(false), open)

  const s = controlStyles({ size: sizeProp ?? field?.size ?? 'medium', invalid: !!invalid || !!field?.invalid || !!rejected, disabled: !!disabled, open: show })
  const commitText = () => {
    const bad = add([text])
    setText(bad.join(', '))
  }
  return (
    <div
      ref={root}
      className={s.root({ className: cx('flex-wrap cursor-text gap-1 py-1', className) })}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault()
          input.current?.focus()
        }
      }}
    >
      <ul aria-label={tr('tagEntered')} className="contents m-0 list-none p-0">
        {value.map((t, i) => (
          <li
            key={`${t}-${i}`}
            className={cx(
              'inline-flex max-w-full items-center gap-1 rounded bg-surface-3 ps-2 pe-0.5 text-300 leading-5',
              armed && i === value.length - 1 && 'bg-brand-subtle ring-1 ring-brand',
            )}
          >
            <span className="truncate">{t}</span>
            {!disabled && (
              <button type="button" aria-label={tr('removeItem', t)} className="grid size-5 cursor-pointer place-items-center rounded border-0 bg-transparent p-0 text-fg-3 hover:bg-hover hover:text-fg" onClick={() => (onChange?.(value.filter((_, k) => k !== i)), input.current?.focus())}>
                <BongIcon name="dismiss" size={12} strokeWidth={2} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <input
        ref={input}
        id={id ?? field?.id}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={show}
        aria-controls={show ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${listId}-opt-${active}` : undefined}
        aria-invalid={invalid || !!rejected || field?.invalid || undefined}
        aria-describedby={field?.describedBy}
        title={rejected ?? undefined}
        autoComplete="off"
        className={s.input({ className: 'min-w-24 py-0.5' })}
        value={text}
        disabled={disabled || (full && !text)}
        placeholder={full ? tr('tagFull', max!) : value.length ? '' : placeholder}
        onChange={(e) => {
          const v = e.target.value
          setArmed(false)
          setRejected(null)
          setOpen(true)
          setActive(-1)
          if (sepRe.test(v)) {
            const parts = v.split(sepRe)
            const rest = parts.pop() ?? ''
            const bad = add(parts)
            setText([...bad, rest].filter(Boolean).join(', '))
          } else setText(v)
        }}
        onPaste={(e) => {
          const t = e.clipboardData.getData('text')
          if (sepRe.test(t)) {
            e.preventDefault()
            const bad = add(t.split(sepRe))
            setText(bad.join(', '))
          }
        }}
        onBlur={(e) => {
          if (listRef.current?.contains(e.relatedTarget as Node)) return
          if (text.trim()) commitText()
          setArmed(false)
          setOpen(false)
        }}
        onKeyDown={(e) => {
          if (show && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + sugg.length) % sugg.length)
          } else if (e.key === 'Enter') {
            if (show && active >= 0) {
              e.preventDefault()
              add([sugg[active]])
              setText('')
            } else if (text.trim()) {
              e.preventDefault()
              commitText()
            }
          } else if (e.key === 'Backspace' && !text && value.length) {
            if (armed) {
              onChange?.(value.slice(0, -1))
              setArmed(false)
            } else setArmed(true)
          } else if (e.key === 'Escape') {
            if (show) {
              e.stopPropagation()
              setOpen(false)
            }
            setArmed(false)
          } else setArmed(false)
        }}
      />
      <BongListboxPopup
        ref={listRef}
        id={listId}
        anchor={root}
        open={show}
        items={sugg.map((x) => ({ key: x, label: x }))}
        active={active}
        onActive={setActive}
        query={text}
        onPick={(o) => {
          add([o.label])
          setText('')
          input.current?.focus()
        }}
      />
      {max !== undefined && <span className="ms-auto shrink-0 self-center pe-1 text-200 text-fg-3 tabular-nums" aria-live="polite">{value.length}/{max}</span>}
    </div>
  )
}
