import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { clampOffset, coverScale, cropImage, renderCrop, type CropTransform, type ImageResult, type ImageSource, type OutputOptions } from '../core/image'
import { useT } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongIcon } from './Icon'
import { BongSlider } from './Slider'

export interface ImageCropperHandle {
  /** Xuất vùng đã cắt (Blob + object URL) */
  crop(options?: OutputOptions): Promise<ImageResult>
  /** Canvas của vùng đã cắt (để vẽ tiếp / gửi base64) */
  toCanvas(options?: OutputOptions): HTMLCanvasElement | null
  reset(): void
}

export interface ImageCropperProps {
  src: ImageSource
  /** Tỷ lệ khung cắt rộng / cao. Mặc định 1 */
  aspect?: number
  /** circle: khung tròn (ảnh đại diện) — khi xuất PNG / WebP các góc trong suốt */
  shape?: 'rect' | 'circle'
  /** Chiều cao vùng làm việc. Mặc định 320 */
  height?: number
  /** Phóng to tối đa so với vừa khung. Mặc định 4 */
  maxZoom?: number
  /** Hiện thanh phóng to, xoay, lật. Mặc định true */
  controls?: boolean
  /** Lưới 3×3 trong khung */
  grid?: boolean
  /** Gọi khi người dùng đổi vùng cắt (đã ổn định) */
  onChange?: (t: CropTransform) => void
  className?: string
  ref?: Ref<ImageCropperHandle>
}

/**
 * Cắt ảnh: kéo để di chuyển, cuộn / chụm để phóng, xoay 90° hoặc chỉnh góc ±45°, lật ngang.
 * Khung cắt cố định theo `aspect`; ảnh luôn phủ kín khung. Xuất bằng `ref.crop({ type, quality, maxWidth })`.
 */
export function BongImageCropper({ src, aspect = 1, shape = 'rect', height = 320, maxZoom = 4, controls = true, grid = true, onChange, className, ref }: ImageCropperProps) {
  const t = useT()
  const wrap = useRef<HTMLDivElement>(null)
  const imgEl = useRef<HTMLImageElement>(null)
  const [size, setSize] = useState({ w: 0, h: height })
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [quarter, setQuarter] = useState(0) // số lần xoay 90°
  const [fine, setFine] = useState(0) // −45 … 45
  const [flip, setFlip] = useState(false)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; dist?: number; zoom?: number } | null>(null)
  const pts = useRef(new Map<number, { x: number; y: number }>())

  const url = useMemo(() => (typeof src === 'string' ? src : URL.createObjectURL(src)), [src])
  useEffect(() => () => { if (typeof src !== 'string') URL.revokeObjectURL(url) }, [url, src])
  useEffect(() => {
    setNat(null)
    reset()
  }, [url])

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  // khung cắt: chừa lề 24 px
  const pad = 24
  const availW = Math.max(40, size.w - pad * 2)
  const availH = Math.max(40, size.h - pad * 2)
  const fw = Math.min(availW, availH * aspect)
  const fh = fw / aspect
  const rotation = quarter * 90 + fine
  const base = nat ? coverScale(nat.w, nat.h, fw, fh, rotation) : 1
  const scale = base * zoom
  const pos = nat ? clampOffset(off.x, off.y, nat.w, nat.h, fw, fh, scale, rotation) : off
  const transform: CropTransform = { frameWidth: fw, frameHeight: fh, x: pos.x, y: pos.y, scale, rotation, flipX: flip }

  function reset() {
    setZoom(1)
    setQuarter(0)
    setFine(0)
    setFlip(false)
    setOff({ x: 0, y: 0 })
  }

  const tRef = useRef(transform)
  tRef.current = transform
  useImperativeHandle(ref, () => ({
    crop: (o) => cropImage(imgEl.current!, tRef.current, { ...o, circle: shape === 'circle' }),
    toCanvas: (o) => (imgEl.current && nat ? renderCrop(imgEl.current, tRef.current, { ...o, circle: shape === 'circle' }) : null),
    reset,
  }))

  // báo thay đổi sau khi người dùng ngừng thao tác
  useEffect(() => {
    if (!nat || !onChange) return
    const id = setTimeout(() => onChange(tRef.current), 150)
    return () => clearTimeout(id)
  }, [nat, zoom, quarter, fine, flip, pos.x, pos.y, fw, fh])

  const setZoomAround = (z: number) => setZoom(Math.min(maxZoom, Math.max(1, z)))
  const nudge = (dx: number, dy: number) => setOff({ x: pos.x + dx, y: pos.y + dy })

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div
        ref={wrap}
        tabIndex={0}
        role="group"
        aria-roledescription="image cropper"
        aria-label={t('cropArea')}
        className="relative touch-none overflow-hidden rounded-md bg-[repeating-conic-gradient(var(--bong-bg-4)_0_25%,var(--bong-bg-3)_0_50%)] bg-size-[16px_16px] outline-none select-none focus-visible:ring-fluent"
        style={{ height }}
        onWheel={(e) => setZoomAround(zoom * Math.exp(-e.deltaY * 0.002))}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 20 : 4
          const map: Record<string, () => void> = {
            ArrowLeft: () => nudge(step, 0),
            ArrowRight: () => nudge(-step, 0),
            ArrowUp: () => nudge(0, step),
            ArrowDown: () => nudge(0, -step),
            '+': () => setZoomAround(zoom * 1.1),
            '=': () => setZoomAround(zoom * 1.1),
            '-': () => setZoomAround(zoom / 1.1),
            r: () => setQuarter((q) => q + 1),
            R: () => setQuarter((q) => q - 1),
            '0': reset,
          }
          if (map[e.key]) {
            e.preventDefault()
            map[e.key]()
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const p = [...pts.current.values()]
          drag.current = p.length === 2 ? { x: 0, y: 0, ox: pos.x, oy: pos.y, dist: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), zoom } : { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y }
        }}
        onPointerMove={(e) => {
          if (!pts.current.has(e.pointerId) || !drag.current) return
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const d = drag.current
          const p = [...pts.current.values()]
          if (p.length === 2 && d.dist) return setZoomAround(d.zoom! * (Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / d.dist))
          setOff({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y })
        }}
        onPointerUp={(e) => {
          pts.current.delete(e.pointerId)
          if (!pts.current.size) {
            drag.current = null
            setOff(pos) // chốt vị trí đã giới hạn
          }
        }}
        onPointerCancel={(e) => {
          pts.current.delete(e.pointerId)
          drag.current = null
        }}
      >
        <img
          ref={imgEl}
          src={url}
          alt=""
          draggable={false}
          crossOrigin={typeof src === 'string' && /^https?:/.test(src) && !src.startsWith(location.origin) ? 'anonymous' : undefined}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          className={cn('pointer-events-none absolute top-1/2 left-1/2 max-w-none cursor-move', !nat && 'invisible')}
          style={{
            width: nat?.w,
            height: nat?.h,
            transform: `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px) rotate(${rotation}deg) scale(${(flip ? -1 : 1) * scale}, ${scale})`,
            transition: drag.current ? 'none' : 'transform 120ms ease-out',
          }}
        />
        {/* Khung cắt: phần ngoài khung tối đi */}
        <div
          aria-hidden
          className={cn('pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]', shape === 'circle' ? 'rounded-full' : 'rounded-[2px]')}
          style={{ width: fw, height: fh }}
        >
          {grid && (
            <span className={cn('absolute inset-0 overflow-hidden', shape === 'circle' && 'rounded-full')}>
              <span className="absolute inset-y-0 left-1/3 w-px bg-white/45" />
              <span className="absolute inset-y-0 left-2/3 w-px bg-white/45" />
              <span className="absolute inset-x-0 top-1/3 h-px bg-white/45" />
              <span className="absolute inset-x-0 top-2/3 h-px bg-white/45" />
            </span>
          )}
        </div>
        {!nat && <span className="absolute top-1/2 left-1/2 size-7 -translate-1/2 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
      </div>

      {controls && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex min-w-44 flex-1 items-center gap-2">
            <BongIcon name="zoom-out" size={16} className="shrink-0 text-fg-3" />
            <BongSlider value={zoom} onChange={(v) => setZoom(v as number)} min={1} max={maxZoom} step={0.01} showValue="never" aria-label={t('cropZoom')} className="flex-1" />
            <BongIcon name="zoom-in" size={16} className="shrink-0 text-fg-3" />
          </div>
          <div className="flex min-w-44 flex-1 items-center gap-2">
            <span className="w-10 shrink-0 text-end text-200 text-fg-3 tabular-nums">{fine > 0 ? '+' : ''}{fine}°</span>
            <BongSlider value={fine} onChange={(v) => setFine(v as number)} min={-45} max={45} step={1} showValue="never" aria-label={t('cropRotate')} className="flex-1" />
          </div>
          <div className="flex items-center gap-1">
            <BongButton size="small" appearance="subtle" icon="rotate-left" aria-label={t('rotateLeft')} onClick={() => setQuarter((q) => q - 1)} />
            <BongButton size="small" appearance="subtle" icon="rotate-right" aria-label={t('rotateRight')} onClick={() => setQuarter((q) => q + 1)} />
            <BongButton size="small" appearance="subtle" icon="flip-horizontal" aria-label={t('flip')} aria-pressed={flip} onClick={() => setFlip((f) => !f)} />
            <BongButton size="small" appearance="subtle" icon="refresh" aria-label={t('zoomReset')} onClick={reset} />
          </div>
        </div>
      )}
    </div>
  )
}
