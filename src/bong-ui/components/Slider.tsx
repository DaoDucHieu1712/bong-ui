import { useT } from '../provider/BongProvider'
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { cx, useField } from '../hooks'

export interface SliderMark { value: number; label?: ReactNode }
export interface SliderProps<V extends number | [number, number] = number | [number, number]> {
  /** 1 số, hoặc [từ, đến] để chọn khoảng */
  value?: V
  onChange?: (value: V) => void
  /** Gọi khi thả chuột / xong thao tác phím (để gọi API) */
  onChangeEnd?: (value: V) => void
  min?: number
  max?: number
  step?: number
  /** true: vạch theo step · mảng: vạch có nhãn */
  marks?: boolean | SliderMark[]
  /** Hiện giá trị: khi kéo / luôn / không */
  showValue?: 'auto' | 'always' | 'never'
  format?: (v: number) => string
  size?: 'small' | 'medium'
  disabled?: boolean
  className?: string
  'aria-label'?: string
  /** Nhãn từng nút khi chọn khoảng */
  thumbLabels?: [string, string]
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Thanh trượt chọn số hoặc khoảng số — kéo, bấm thanh, phím ← → PageUp PageDown Home End */
export function BongSlider<V extends number | [number, number]>({
  value, onChange, onChangeEnd, min = 0, max = 100, step = 1, marks, showValue = 'auto', format = (v) => v.toLocaleString('vi-VN'),
  size = 'medium', disabled, className, 'aria-label': ariaLabel, thumbLabels: thumbLabelsProp,
}: SliderProps<V>) {
  const tr = useT()
  const thumbLabels = thumbLabelsProp ?? [tr('from'), tr('to')]
  const field = useField()
  const track = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const range = Array.isArray(value)
  const vals: number[] = range ? [...(value as [number, number])] : [typeof value === 'number' ? value : min]
  const pct = (v: number) => ((clamp(v, min, max) - min) / (max - min)) * 100
  const snap = (v: number) => {
    const d = (String(step).split('.')[1] ?? '').length
    return +clamp(Math.round((v - min) / step) * step + min, min, max).toFixed(d)
  }
  const emit = (next: number[], end = false) => {
    const out = (range ? [next[0], next[1]] : next[0]) as V
    onChange?.(out)
    if (end) onChangeEnd?.(out)
  }
  const setAt = (i: number, v: number, end = false) => {
    const next = [...vals]
    // 2 nút không vượt qua nhau
    next[i] = range ? (i === 0 ? Math.min(snap(v), vals[1]) : Math.max(snap(v), vals[0])) : snap(v)
    if (next[i] !== vals[i] || end) emit(next, end)
  }
  const fromPointer = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    const rtl = getComputedStyle(track.current!).direction === 'rtl'
    const ratio = clamp((clientX - r.left) / r.width, 0, 1)
    return min + (rtl ? 1 - ratio : ratio) * (max - min)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return
    e.preventDefault()
    const v = fromPointer(e.clientX)
    // khoảng: bấm ngoài 2 nút → nút phía đó; bấm giữa → nút gần hơn
    const i = !range ? 0 : v <= vals[0] ? 0 : v >= vals[1] ? 1 : v - vals[0] <= vals[1] - v ? 0 : 1
    setDrag(i)
    setAt(i, v)
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    ;(el.querySelectorAll<HTMLElement>('[role=slider]')[i])?.focus()
    let last = v
    const move = (ev: globalThis.PointerEvent) => {
      last = fromPointer(ev.clientX)
      setAt(i, last)
    }
    const up = () => {
      setDrag(null)
      setAt(i, last, true)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
  }
  const onKey = (e: KeyboardEvent, i: number) => {
    const big = Math.max(step, (max - min) / 10)
    const delta = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }[e.key]
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
    let v: number | undefined
    if (delta !== undefined) v = vals[i] + (rtl && e.key.startsWith('Arrow') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ? -delta : delta)
    else if (e.key === 'Home') v = range && i === 1 ? vals[0] : min
    else if (e.key === 'End') v = range && i === 0 ? vals[1] : max
    if (v === undefined) return
    e.preventDefault()
    setAt(i, v, true)
  }
  const ticks: SliderMark[] = marks === true ? Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, k) => ({ value: min + k * step })) : Array.isArray(marks) ? marks : []
  const lo = range ? pct(vals[0]) : 0
  const hi = pct(vals[range ? 1 : 0])
  const thumb = size === 'small' ? 'size-4' : 'size-5'
  return (
    <div className={cx('relative w-full font-sans select-none', ticks.some((t) => t.label) ? 'pb-6' : '', showValue === 'always' && 'pt-7', className)}>
      <div
        ref={track}
        onPointerDown={onPointerDown}
        className={cx('relative flex touch-none items-center', size === 'small' ? 'h-6' : 'h-8', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}
      >
        <div className={cx('absolute inset-x-0 rounded-full bg-stroke-accessible/40', size === 'small' ? 'h-0.5' : 'h-1')} />
        <div className={cx('absolute rounded-full', size === 'small' ? 'h-0.5' : 'h-1', disabled ? 'bg-fg-disabled' : 'bg-brand')} style={{ insetInlineStart: `${lo}%`, width: `${hi - lo}%` }} />
        {ticks.map((t) => (
          <span key={t.value} aria-hidden className={cx('absolute size-1 -translate-x-1/2 rounded-full rtl:translate-x-1/2', t.value >= (range ? vals[0] : min) && t.value <= vals[range ? 1 : 0] ? 'bg-fg-on-brand/80' : 'bg-fg-3/50')} style={{ insetInlineStart: `${pct(t.value)}%` }}>
            {t.label !== undefined && <span className="absolute top-3 left-1/2 -translate-x-1/2 text-200 whitespace-nowrap text-fg-3">{t.label}</span>}
          </span>
        ))}
        {vals.map((v, i) => {
          const tip = showValue === 'always' || (showValue === 'auto' && drag === i)
          return (
            <div
              key={i}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label={range ? `${ariaLabel ? `${ariaLabel} — ` : ''}${thumbLabels[i]}` : ariaLabel}
              aria-valuemin={range && i === 1 ? vals[0] : min}
              aria-valuemax={range && i === 0 ? vals[1] : max}
              aria-valuenow={v}
              aria-valuetext={format(v)}
              aria-disabled={disabled || undefined}
              aria-describedby={field?.describedBy}
              id={i === 0 ? field?.id : undefined}
              onKeyDown={(e) => !disabled && onKey(e, i)}
              className={cx(
                'group/thumb absolute -translate-x-1/2 rounded-full border-2 bg-surface shadow-4 outline-none rtl:translate-x-1/2',
                thumb,
                disabled ? 'border-fg-disabled' : 'border-brand hover:scale-110 focus-visible:ring-fluent',
                'transition-transform',
              )}
              style={{ insetInlineStart: `${pct(v)}%` }}
            >
              <span className={cx('absolute inset-1 rounded-full', disabled ? 'bg-fg-disabled' : 'bg-brand')} />
              <span
                aria-hidden
                className={cx(
                  'pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded bg-inverted px-1.5 py-0.5 text-200 font-semibold whitespace-nowrap text-fg-inverted transition-opacity',
                  tip ? 'opacity-100' : showValue === 'auto' ? 'opacity-0 group-focus-visible/thumb:opacity-100' : 'opacity-0',
                )}
              >
                {format(v)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
