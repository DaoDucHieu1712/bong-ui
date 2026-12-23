import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongSegmented } from './Segmented'

type Pt = { x: number; y: number; p: number }
type Stroke = Pt[]

export interface SignaturePadHandle {
  clear(): void
  undo(): void
  isEmpty(): boolean
  /** PNG nền trong suốt (hoặc nền trắng nếu background) */
  toDataURL(type?: 'image/png' | 'image/jpeg'): string
  toBlob(type?: 'image/png' | 'image/jpeg'): Promise<Blob>
  /** SVG vector (chữ ký vẽ) */
  toSvg(): string
}

export interface SignaturePadProps {
  /** Nhãn vùng ký (đọc cho trình đọc màn hình) */
  label?: string
  height?: number
  /** Màu mực. Mặc định xanh đậm như bút ký */
  color?: string
  /** Độ dày nét min / max (theo tốc độ và lực bút) */
  minWidth?: number
  maxWidth?: number
  /** Cho phép gõ tên thay vì vẽ (người dùng bàn phím / không có chuột). Mặc định true */
  allowTyped?: boolean
  /** Nền khi xuất (mặc định trong suốt) */
  background?: string
  /** Gọi sau mỗi nét / khi gõ — empty = chưa ký */
  onChange?: (empty: boolean) => void
  disabled?: boolean
  className?: string
  ref?: Ref<SignaturePadHandle>
}

const SCRIPT_FONT = "'Segoe Script', 'Brush Script MT', 'Dancing Script', cursive"

/**
 * Ô ký tay: chuột, bút cảm ứng (theo lực bấm), ngón tay. Nét mượt (đường cong), dày mỏng theo tốc độ.
 * Có chế độ “Gõ tên” để người dùng bàn phím vẫn ký được. Xuất PNG / JPEG / SVG.
 */
export function BongSignaturePad({ label, height = 180, color = '#1f3a93', minWidth = 1, maxWidth = 3.2, allowTyped = true, background, onChange, disabled, className, ref }: SignaturePadProps) {
  const t = useT()
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const strokes = useRef<Stroke[]>([])
  const cur = useRef<Stroke | null>(null)
  const [mode, setMode] = useState<'draw' | 'type'>('draw')
  const [typed, setTyped] = useState('')
  const [count, setCount] = useState(0)
  const [w, setW] = useState(0)

  const widthAt = (a: Pt, b: Pt) => {
    const v = Math.hypot(b.x - a.x, b.y - a.y)
    const byPressure = b.p > 0 && b.p !== 0.5 ? minWidth + (maxWidth - minWidth) * b.p : null
    return byPressure ?? Math.max(minWidth, maxWidth - v * 0.12)
  }
  const drawStroke = (ctx: CanvasRenderingContext2D, s: Stroke) => {
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (s.length === 1) {
      ctx.beginPath()
      ctx.arc(s[0].x, s[0].y, maxWidth / 2, 0, Math.PI * 2)
      ctx.fill()
      return
    }
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1]
      const b = s[i]
      const mid0 = i > 1 ? { x: (s[i - 2].x + a.x) / 2, y: (s[i - 2].y + a.y) / 2 } : a
      const mid1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      ctx.lineWidth = widthAt(a, b)
      ctx.beginPath()
      ctx.moveTo(mid0.x, mid0.y)
      ctx.quadraticCurveTo(a.x, a.y, mid1.x, mid1.y)
      ctx.stroke()
    }
  }
  const redraw = useCallback(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    if (mode === 'type') {
      if (typed) {
        ctx.fillStyle = color
        let fs = Math.min(height * 0.42, 56)
        ctx.font = `${fs}px ${SCRIPT_FONT}`
        while (ctx.measureText(typed).width > c.clientWidth - 48 && fs > 14) ctx.font = `${(fs -= 2)}px ${SCRIPT_FONT}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(typed, c.clientWidth / 2, height * 0.66)
      }
      return
    }
    strokes.current.forEach((s) => drawStroke(ctx, s))
  }, [mode, typed, color, height, minWidth, maxWidth])

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const c = canvas.current
    if (!c || !w) return
    const dpr = window.devicePixelRatio || 1
    c.width = Math.round(w * dpr)
    c.height = Math.round(height * dpr)
    redraw()
  }, [w, height, redraw])

  const empty = mode === 'type' ? !typed.trim() : strokes.current.length === 0
  useEffect(() => onChange?.(empty), [empty, count, typed])

  const clear = () => {
    strokes.current = []
    setTyped('')
    setCount((n) => n + 1)
    requestAnimationFrame(redraw)
  }
  const undo = () => {
    strokes.current.pop()
    setCount((n) => n + 1)
    redraw()
  }
  const exportCanvas = (type: string) => {
    const src = canvas.current!
    if (!background && type === 'image/png') return src
    const c = document.createElement('canvas')
    c.width = src.width
    c.height = src.height
    const ctx = c.getContext('2d')!
    ctx.fillStyle = background ?? '#ffffff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(src, 0, 0)
    return c
  }
  useImperativeHandle(ref, () => ({
    clear,
    undo,
    isEmpty: () => empty,
    toDataURL: (type = 'image/png') => exportCanvas(type).toDataURL(type),
    toBlob: (type = 'image/png') => new Promise((res) => exportCanvas(type).toBlob((b) => res(b!), type)),
    toSvg: () => {
      const W = canvas.current?.clientWidth ?? w
      if (mode === 'type')
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}"><text x="${W / 2}" y="${height * 0.66}" text-anchor="middle" font-family="${SCRIPT_FONT.replace(/"/g, '')}" font-size="${Math.min(height * 0.42, 56)}" fill="${color}">${typed.replace(/[<&>]/g, (c) => `&#${c.charCodeAt(0)};`)}</text></svg>`
      const paths = strokes.current
        .map((s) => (s.length === 1 ? `<circle cx="${s[0].x.toFixed(1)}" cy="${s[0].y.toFixed(1)}" r="${maxWidth / 2}" fill="${color}"/>` : `<path d="M${s.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}" fill="none" stroke="${color}" stroke-width="${((minWidth + maxWidth) / 2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`))
        .join('')
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}">${background ? `<rect width="100%" height="100%" fill="${background}"/>` : ''}${paths}</svg>`
    },
  }))

  const local = (e: React.PointerEvent): Pt => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pressure }
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {allowTyped && (
        <div className="flex items-center gap-2">
          <BongSegmented size="small" aria-label={t('signature')} value={mode} onChange={(v) => (setMode(v as 'draw' | 'type'), setCount((n) => n + 1))} options={[{ label: 'Vẽ', value: 'draw' }, { label: 'Gõ tên', value: 'type' }]} />
          {mode === 'type' && (
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={disabled}
              aria-label={t('signature')}
              placeholder="Họ và tên"
              className="h-7 min-w-0 flex-1 rounded border border-stroke bg-surface px-2 font-sans text-300 text-fg outline-none focus:border-brand focus:ring-fluent"
            />
          )}
        </div>
      )}
      <div ref={wrap} className={cn('relative overflow-hidden rounded-md border border-stroke-2 bg-surface', disabled && 'opacity-60')} style={{ height }}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={`${label ?? t('signatureArea')}${empty ? '' : ' — ' + t('signature')}`}
          className={cn('block size-full touch-none', mode === 'draw' && !disabled && 'cursor-crosshair')}
          onPointerDown={(e) => {
            if (mode !== 'draw' || disabled || (e.pointerType === 'mouse' && e.button !== 0)) return
            e.currentTarget.setPointerCapture(e.pointerId)
            cur.current = [local(e)]
            strokes.current.push(cur.current)
            redraw()
          }}
          onPointerMove={(e) => {
            if (!cur.current) return
            const evts = (e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]) as PointerEvent[]
            const r = canvas.current!.getBoundingClientRect()
            for (const ev of evts) {
              const p = { x: ev.clientX - r.left, y: ev.clientY - r.top, p: ev.pressure }
              const last = cur.current[cur.current.length - 1]
              if (Math.hypot(p.x - last.x, p.y - last.y) >= 1.5) cur.current.push(p)
            }
            redraw()
          }}
          onPointerUp={() => {
            if (!cur.current) return
            cur.current = null
            setCount((n) => n + 1)
          }}
          onPointerCancel={() => (cur.current = null)}
        />
        {/* Dòng ký */}
        <div aria-hidden className="pointer-events-none absolute inset-x-6 border-b border-dashed border-stroke-accessible" style={{ top: height * 0.72 }} />
        <span aria-hidden className="pointer-events-none absolute left-6 text-500 text-fg-4" style={{ top: height * 0.72 - 30 }}>✕</span>
        {empty && mode === 'draw' && <span aria-hidden className="pointer-events-none absolute inset-x-0 text-center text-300 text-fg-4" style={{ top: height * 0.72 + 8 }}>{t('signHere')}</span>}
      </div>
      <div className="flex items-center gap-2">
        {mode === 'draw' && <BongButton size="small" appearance="subtle" icon="rotate-left" disabled={disabled || empty} onClick={undo}>{t('undo')}</BongButton>}
        <BongButton size="small" appearance="subtle" icon="delete" disabled={disabled || empty} onClick={clear}>{t('clear')}</BongButton>
      </div>
    </div>
  )
}
