import { useT } from '../provider/BongProvider'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { minutesToTime, parseTime, timeToMinutes } from '../core/inputFormat'
import { useClickOutside, useField } from '../hooks'
import { BongIcon } from './Icon'
import { BongListboxPopup } from './Listbox'
import { controlStyles } from './styles'

export interface TimePickerProps {
  /** "HH:mm" (24 giờ) */
  value?: string | null
  onChange?: (value: string | null) => void
  /** Bước giữa các mốc trong danh sách (phút) */
  step?: number
  min?: string
  max?: string
  /** Định dạng hiển thị: 24 giờ hoặc 12 giờ (SA / CH) */
  hour12?: boolean
  placeholder?: string
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  disabled?: boolean
  invalid?: boolean
  clearable?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

const show12 = (t: string, am: string, pm: string) => {
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? am : pm}`
}

/** Chọn giờ: gõ tự nhiên (930, 9h30, 21, 9pm) hoặc chọn từ danh sách theo bước phút */
export function BongTimePicker({
  value = null, onChange, step = 30, min = '00:00', max = '23:59', hour12, placeholder = 'hh:mm', size: sizeProp, appearance = 'outline',
  disabled, invalid, clearable = true, className, id, 'aria-label': ariaLabel,
}: TimePickerProps) {
  const tr = useT()
  const field = useField()
  const listId = useId()
  const root = useRef<HTMLSpanElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const fmt = (t: string | null) => (t ? (hour12 ? show12(t, tr('am'), tr('pm')) : t) : '')
  const [text, setText] = useState(fmt(value))
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [bad, setBad] = useState(false)
  useEffect(() => setText(fmt(value)), [value, hour12])

  const times = useMemo(() => {
    const out: string[] = []
    for (let m = timeToMinutes(min); m <= timeToMinutes(max); m += step) out.push(minutesToTime(m))
    return out
  }, [min, max, step])
  const inRange = (t: string) => timeToMinutes(t) >= timeToMinutes(min) && timeToMinutes(t) <= timeToMinutes(max)
  const nearest = (t: string | null) => {
    if (!t) return -1
    const n = timeToMinutes(t)
    let best = 0
    times.forEach((x, i) => Math.abs(timeToMinutes(x) - n) < Math.abs(timeToMinutes(times[best]) - n) && (best = i))
    return best
  }
  const openList = () => {
    setOpen(true)
    setActive(nearest(parseTime(text) ?? value))
  }
  const commit = (t: string | null) => {
    setBad(false)
    setText(fmt(t))
    if (t !== value) onChange?.(t)
  }
  /** Rời ô / Enter: đọc chữ đã gõ */
  const commitText = () => {
    if (!text.trim()) return commit(null)
    const t = parseTime(text)
    if (t && inRange(t)) commit(t)
    else setBad(true)
  }
  useClickOutside([root, listRef], () => setOpen(false), open)
  const isInvalid = !!invalid || !!field?.invalid || bad
  const s = controlStyles({ size: sizeProp ?? field?.size ?? 'medium', appearance, invalid: isInvalid, disabled: !!disabled, open })
  return (
    <span ref={root} className={s.root({ className })}>
      <input
        ref={input}
        id={id ?? field?.id}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-opt-${active}` : undefined}
        aria-invalid={isInvalid || undefined}
        aria-describedby={field?.describedBy}
        title={bad ? tr('timeInvalid') + (min !== '00:00' || max !== '23:59' ? tr('timeRange', min, max) : '') : undefined}
        inputMode="numeric"
        autoComplete="off"
        className={s.input()}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => {
          setText(e.target.value)
          setBad(false)
          const t = parseTime(e.target.value)
          if (open && t) setActive(nearest(t))
        }}
        onBlur={(e) => {
          if (listRef.current?.contains(e.relatedTarget as Node)) return
          commitText()
          setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (!open) return openList()
            setActive((a) => Math.max(0, Math.min(times.length - 1, (a < 0 ? 0 : a) + (e.key === 'ArrowDown' ? 1 : -1))))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            if (open && active >= 0) commit(times[active])
            else commitText()
            setOpen(false)
          } else if (e.key === 'Escape' && open) {
            e.stopPropagation()
            setOpen(false)
          }
        }}
      />
      {clearable && text && !disabled && (
        <button type="button" tabIndex={-1} aria-label={tr('clear')} className={s.btn()} onClick={() => (commit(null), input.current?.focus())}>
          <BongIcon name="dismiss" size={14} strokeWidth={2} />
        </button>
      )}
      <button type="button" tabIndex={-1} aria-label={tr('timeOpen')} disabled={disabled} className={s.btn()} onClick={() => (open ? setOpen(false) : (openList(), input.current?.focus()))}>
        <BongIcon name="clock" size={sizeProp === 'small' ? 16 : 18} />
      </button>
      <BongListboxPopup
        ref={listRef}
        id={listId}
        anchor={root}
        open={open}
        maxHeight={240}
        items={times.map((t) => ({ key: t, label: fmt(t) }))}
        selectedKey={value}
        active={active}
        onActive={setActive}
        onPick={(o) => {
          commit(o.key)
          setOpen(false)
        }}
      />
    </span>
  )
}
