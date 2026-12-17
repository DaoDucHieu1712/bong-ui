import { useT, BongPortal } from '../provider/BongProvider'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { contrastRatio, hexToHsv, hsvToHex, normalizeHex, type HSV } from '../core/inputFormat'
import { cx, useClickOutside, useEscape, useField, useFloating } from '../hooks'
import { BongIcon } from './Icon'
import { BongInput } from './Input'
import { controlStyles, surfaceClass } from './styles'

/** Bảng màu Fluent dùng cho nhãn / biểu đồ */
export const FLUENT_SWATCHES = ['#0f6cbd', '#115ea3', '#038387', '#107c10', '#498205', '#8764b8', '#5c2e91', '#c239b3', '#e3008c', '#c50f1f', '#d13438', '#da3b01', '#ca5010', '#eaa300', '#986f0b', '#616161', '#242424', '#ffffff']

export interface ColorPickerProps {
  /** Mã hex #rrggbb */
  value?: string | null
  onChange?: (hex: string) => void
  swatches?: string[]
  /** Hiện bảng chọn trực tiếp thay vì nút mở popup */
  inline?: boolean
  /** Ẩn vùng chọn tự do — chỉ cho chọn trong bảng màu */
  swatchesOnly?: boolean
  size?: 'small' | 'medium' | 'large'
  disabled?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

function Panel({ value, onChange, swatches, swatchesOnly }: { value: string; onChange: (hex: string) => void; swatches: string[]; swatchesOnly?: boolean }) {
  const tr = useT()
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value))
  const [hex, setHex] = useState(value)
  // đồng bộ khi value đổi từ ngoài (giữ hue khi màu xám)
  useEffect(() => {
    if (normalizeHex(value) !== hsvToHex(hsv)) {
      const n = hexToHsv(value)
      setHsv((o) => ({ ...n, h: n.s === 0 ? o.h : n.h }))
    }
    setHex(value)
  }, [value])
  const set = (n: HSV) => {
    setHsv(n)
    const h = hsvToHex(n)
    setHex(h)
    onChange(h)
  }
  const area = useRef<HTMLDivElement>(null)
  const hue = useRef<HTMLDivElement>(null)
  const drag = (el: HTMLDivElement, e: PointerEvent, apply: (x: number, y: number) => void) => {
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    const at = (ev: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect()
      apply(clamp((ev.clientX - r.left) / r.width), clamp((ev.clientY - r.top) / r.height))
    }
    at(e)
    const move = (ev: globalThis.PointerEvent) => at(ev)
    const up = () => (el.removeEventListener('pointermove', move), el.removeEventListener('pointerup', up))
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
  }
  const areaKey = (e: KeyboardEvent) => {
    const d = e.shiftKey ? 0.1 : 0.01
    const m = { ArrowRight: [d, 0], ArrowLeft: [-d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key]
    if (!m) return
    e.preventDefault()
    set({ ...hsv, s: clamp(hsv.s + m[0]), v: clamp(hsv.v + m[1]) })
  }
  const hueKey = (e: KeyboardEvent) => {
    const d = (e.shiftKey ? 10 : 1) * ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key] ?? 0)
    if (e.key === 'Home') return (e.preventDefault(), set({ ...hsv, h: 0 }))
    if (e.key === 'End') return (e.preventDefault(), set({ ...hsv, h: 359 }))
    if (!d) return
    e.preventDefault()
    set({ ...hsv, h: (hsv.h + d + 360) % 360 })
  }
  const pure = hsvToHex({ h: hsv.h, s: 1, v: 1 })
  const cw = contrastRatio(value, '#ffffff')
  const cb = contrastRatio(value, '#000000')
  const grade = (c: number) => (c >= 7 ? 'AAA' : c >= 4.5 ? 'AA' : c >= 3 ? tr('contrastLarge') : tr('contrastFail'))
  const eye = typeof window !== 'undefined' && 'EyeDropper' in window
  return (
    <div className="flex w-60 flex-col gap-3">
      {!swatchesOnly && (
        <>
          <div
            ref={area}
            role="slider"
            tabIndex={0}
            aria-label={tr('colorArea')}
            aria-valuetext={tr('colorAreaValue', Math.round(hsv.s * 100), Math.round(hsv.v * 100))}
            aria-valuenow={Math.round(hsv.s * 100)}
            onPointerDown={(e) => drag(area.current!, e, (x, y) => set({ ...hsv, s: x, v: 1 - y }))}
            onKeyDown={areaKey}
            className="relative h-36 cursor-crosshair touch-none rounded-md outline-none focus-visible:ring-fluent"
            style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})` }}
          >
            <span className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.4)]" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: value }} />
          </div>
          <div
            ref={hue}
            role="slider"
            tabIndex={0}
            aria-label={tr('colorHue')}
            aria-valuemin={0}
            aria-valuemax={359}
            aria-valuenow={hsv.h}
            onPointerDown={(e) => drag(hue.current!, e, (x) => set({ ...hsv, h: Math.min(359, Math.round(x * 360)) }))}
            onKeyDown={hueKey}
            className="relative h-3 cursor-pointer touch-none rounded-full outline-none focus-visible:ring-fluent"
            style={{ background: 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' }}
          >
            <span className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,.4)]" style={{ left: `${(hsv.h / 360) * 100}%`, background: pure }} />
          </div>
        </>
      )}
      <div role="listbox" aria-label={tr('colorSwatches')} className="grid grid-cols-9 gap-1.5">
        {swatches.map((c) => {
          const on = normalizeHex(c) === normalizeHex(value)
          return (
            <button
              key={c}
              type="button"
              role="option"
              aria-selected={on}
              aria-label={c}
              title={c}
              onClick={() => onChange(normalizeHex(c)!)}
              className={cx('size-5.5 cursor-pointer rounded-full border border-black/15 p-0 outline-none focus-visible:ring-fluent', on && 'ring-2 ring-brand ring-offset-2 ring-offset-surface')}
              style={{ background: c }}
            />
          )
        })}
      </div>
      {!swatchesOnly && (
        <div className="flex items-center gap-2">
          <span className="size-8 shrink-0 rounded border border-black/15" style={{ background: value }} />
          <BongInput
            size="small"
            aria-label={tr('colorHex')}
            value={hex}
            className="font-mono"
            invalid={!normalizeHex(hex)}
            onChange={(t) => {
              setHex(t)
              const n = normalizeHex(t)
              if (n) onChange(n)
            }}
          />
          {eye && (
            <button
              type="button"
              aria-label={tr('colorEyedropper')}
              title={tr('colorEyedropper')}
              className="grid size-7 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-2 hover:bg-hover"
              onClick={async () => {
                try {
                  const r = await new (window as any).EyeDropper().open()
                  const n = normalizeHex(r.sRGBHex)
                  if (n) onChange(n)
                } catch {
                  /* người dùng huỷ */
                }
              }}
            >
              <BongIcon name="edit" size={16} />
            </button>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5 text-200">
        <span data-contrast-sample className="rounded px-2 py-1 text-white" style={{ background: value }}>{tr('colorOnWhite')} {cw.toFixed(1)}:1 · {grade(cw)}</span>
        <span data-contrast-sample className="rounded px-2 py-1 text-black" style={{ background: value }}>{tr('colorOnBlack')} {cb.toFixed(1)}:1 · {grade(cb)}</span>
      </div>
    </div>
  )
}

/** Chọn màu: vùng bão hoà / sáng, thanh hue, bảng màu, mã hex, công cụ hút màu, kiểm tra độ tương phản */
export function BongColorPicker({ value, onChange, swatches = FLUENT_SWATCHES, inline, swatchesOnly, size: sizeProp, disabled, className, id, 'aria-label': ariaLabelProp }: ColorPickerProps) {
  const tr = useT()
  const ariaLabel = ariaLabelProp ?? tr('colorPick')
  const field = useField()
  const panelId = useId()
  const color = normalizeHex(value ?? '') ?? '#0f6cbd'
  const set = (hex: string) => onChange?.(hex)
  const trigger = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const { style } = useFloating(trigger, pop, open, { placement: 'bottom-start' })
  useClickOutside([trigger, pop], () => setOpen(false), open)
  useEscape(open, () => (setOpen(false), trigger.current?.focus()))
  if (inline) return <div className={className}><Panel value={color} onChange={set} swatches={swatches} swatchesOnly={swatchesOnly} /></div>
  const s = controlStyles({ size: sizeProp ?? field?.size ?? 'medium', invalid: !!field?.invalid, disabled: !!disabled, open })
  return (
    <>
      <button
        ref={trigger}
        id={id ?? field?.id}
        type="button"
        aria-label={`${ariaLabel}: ${value ?? tr('colorNone')}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-describedby={field?.describedBy}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={s.root({ className: cx('w-auto cursor-pointer gap-2 text-start', className) })}
      >
        <span className="size-4.5 shrink-0 rounded border border-black/15" style={{ background: value ? color : 'repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 / 8px 8px' }} />
        <span className="min-w-16 font-mono text-fg">{value ? color : '—'}</span>
        <BongIcon name="chevron-down" size={16} className="text-fg-3" />
      </button>
      {open &&
        <BongPortal>{
          <div id={panelId} ref={pop} data-bong-popup="" role="dialog" aria-label={ariaLabel} style={style} className={cx(surfaceClass, 'p-3')}>
            <Panel value={color} onChange={set} swatches={swatches} swatchesOnly={swatchesOnly} />
          </div>}</BongPortal>}
    </>
  )
}
