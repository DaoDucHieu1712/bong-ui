import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Dialog as UIDialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import type { IconName } from './icons'

export interface ViewerImage {
  src: string
  alt: string
  /** Ảnh nhỏ cho dải thumbnail (mặc định = src) */
  thumb?: string
  caption?: ReactNode
  /** Tên tệp khi tải xuống */
  fileName?: string
}

export interface ImageViewerProps {
  images: ViewerImage[]
  /** Ảnh đang mở; null = đóng */
  index: number | null
  onIndexChange: (index: number | null) => void
  /** Hiện nút tải xuống. Mặc định true */
  download?: boolean
  /** Dải ảnh nhỏ phía dưới khi có nhiều ảnh. Mặc định true */
  thumbnails?: boolean
  /** Ảnh cuối → ảnh đầu. Mặc định true */
  loop?: boolean
}

const MIN = 0.25
const MAX = 8
const clampZ = (z: number) => Math.min(MAX, Math.max(MIN, z))

function ViewerButton({ icon, label, onClick, disabled, active }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-9 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-white/85 outline-none transition-colors',
        'hover:bg-white/15 hover:text-white active:bg-white/25 focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-40',
        active && 'bg-white/20 text-white',
      )}
    >
      <BongIcon name={icon} size={20} />
    </button>
  )
}

/**
 * Trình xem ảnh toàn màn hình: phóng to (cuộn chuột / chụm 2 ngón / nhấp đúp), kéo để di chuyển khi đã phóng,
 * xoay, lật, tải xuống, chuyển ảnh bằng ← → hoặc vuốt, dải thumbnail.
 * Phím: ← → chuyển ảnh · + − phóng · 0 vừa khung · R xoay · Esc đóng.
 */
export function BongImageViewer({ images, index, onIndexChange, download = true, thumbnails = true, loop = true }: ImageViewerProps) {
  const t = useT()
  const img = index === null ? null : images[index]
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [rot, setRot] = useState(0)
  const [flip, setFlip] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ x: number; y: number; px: number; py: number; dist?: number; zoom?: number; moved?: boolean } | null>(null)

  const reset = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])
  useEffect(() => {
    reset()
    setRot(0)
    setFlip(false)
    setLoaded(false)
    setFailed(false)
  }, [index, reset])

  const n = images.length
  const canPrev = n > 1 && (loop || (index ?? 0) > 0)
  const canNext = n > 1 && (loop || (index ?? 0) < n - 1)
  const go = (d: number) => {
    if (index === null || n < 2) return
    const i = index + d
    if (!loop && (i < 0 || i >= n)) return
    onIndexChange((i + n) % n)
  }

  /** Phóng quanh một điểm (toạ độ so với tâm vùng xem) để điểm đó đứng yên */
  const zoomAt = (next: number, cx = 0, cy = 0) => {
    const z = clampZ(next)
    setPan((p) => (z <= 1 ? { x: 0, y: 0 } : { x: cx - (cx - p.x) * (z / zoom), y: cy - (cy - p.y) * (z / zoom) }))
    setZoom(z)
  }
  const local = (clientX: number, clientY: number) => {
    const r = stage.current!.getBoundingClientRect()
    return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 }
  }

  // Tải trước ảnh kế bên để chuyển ảnh mượt
  useEffect(() => {
    if (index === null || n < 2) return
    for (const d of [1, -1]) {
      const pre = new Image()
      pre.src = images[(index + d + n) % n].src
    }
  }, [index, images, n])

  const fileName = img ? img.fileName ?? decodeURIComponent(img.src.split(/[?#]/)[0].split('/').pop() || 'image') : ''
  const saveImage = async () => {
    if (!img) return
    try {
      const blob = await (await fetch(img.src)).blob()
      const url = URL.createObjectURL(blob)
      const a = Object.assign(document.createElement('a'), { href: url, download: /\.\w{2,5}$/.test(fileName) ? fileName : `${fileName}.${blob.type.split('/')[1] ?? 'png'}` })
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      window.open(img.src, '_blank', 'noopener')
    }
  }

  return (
    <UIDialog open={img !== null} onOpenChange={(o) => !o && onIndexChange(null)}>
      <DialogContent
        showCloseButton={false}
        data-bong-viewer=""
        initialFocus={stage}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-black/95 p-0 text-white shadow-none sm:max-w-none data-open:zoom-in-100 data-closed:zoom-out-100"
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).closest('[data-thumbs]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return
          const k = e.key
          if (k === 'ArrowRight') (e.preventDefault(), go(1))
          else if (k === 'ArrowLeft') (e.preventDefault(), go(-1))
          else if (k === '+' || k === '=') (e.preventDefault(), zoomAt(zoom * 1.25))
          else if (k === '-' || k === '_') (e.preventDefault(), zoomAt(zoom / 1.25))
          else if (k === '0') (e.preventDefault(), reset())
          else if (k === 'r' || k === 'R') (e.preventDefault(), setRot((r) => r + (e.shiftKey ? -90 : 90)))
        }}
      >
        {img && (
          <>
            <header className="flex shrink-0 items-center gap-3 px-3 py-2">
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-400 font-semibold text-white">{img.alt}</DialogTitle>
                <DialogDescription className="text-200 text-white/70">{n > 1 ? t('imageOf', index! + 1, n) : t('imageViewer')}</DialogDescription>
              </div>
              <div className="flex items-center gap-0.5" role="toolbar" aria-label={t('imageViewer')}>
                <ViewerButton icon="zoom-out" label={t('zoomOut')} disabled={zoom <= MIN} onClick={() => zoomAt(zoom / 1.25)} />
                <button type="button" onClick={reset} title={t('zoomReset')} className="min-w-14 cursor-pointer rounded-md border-0 bg-transparent px-1 py-2 font-sans text-200 text-white/85 tabular-nums outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white">
                  {Math.round(zoom * 100)}%
                </button>
                <ViewerButton icon="zoom-in" label={t('zoomIn')} disabled={zoom >= MAX} onClick={() => zoomAt(zoom * 1.25)} />
                <span className="mx-1 h-5 w-px bg-white/25" />
                <ViewerButton icon="rotate-left" label={t('rotateLeft')} onClick={() => setRot((r) => r - 90)} />
                <ViewerButton icon="rotate-right" label={t('rotateRight')} onClick={() => setRot((r) => r + 90)} />
                <ViewerButton icon="flip-horizontal" label={t('flip')} active={flip} onClick={() => setFlip((f) => !f)} />
                {download && <ViewerButton icon="download" label={t('download')} onClick={saveImage} />}
                <span className="mx-1 h-5 w-px bg-white/25" />
                <ViewerButton icon="dismiss" label={t('close')} onClick={() => onIndexChange(null)} />
              </div>
            </header>

            <div className="relative min-h-0 flex-1">
              <div
                ref={stage}
                tabIndex={-1}
                className={cn('absolute inset-0 grid touch-none outline-none place-items-center overflow-hidden select-none', zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in')}
                onWheel={(e) => {
                  const p = local(e.clientX, e.clientY)
                  zoomAt(zoom * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0025)), p.x, p.y)
                }}
                onDoubleClick={(e) => {
                  const p = local(e.clientX, e.clientY)
                  if (zoom > 1) reset()
                  else zoomAt(2.5, p.x, p.y)
                }}
                onPointerDown={(e) => {
                  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
                  pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
                  const pts = [...pointers.current.values()]
                  if (pts.length === 2) {
                    gesture.current = { x: 0, y: 0, px: pan.x, py: pan.y, dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom }
                  } else gesture.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
                }}
                onPointerMove={(e) => {
                  if (!pointers.current.has(e.pointerId) || !gesture.current) return
                  pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
                  const g = gesture.current
                  const pts = [...pointers.current.values()]
                  if (pts.length === 2 && g.dist) {
                    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
                    const mid = local((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2)
                    zoomAt(g.zoom! * (d / g.dist), mid.x, mid.y)
                    return
                  }
                  const dx = e.clientX - g.x
                  const dy = e.clientY - g.y
                  if (Math.abs(dx) + Math.abs(dy) > 4) g.moved = true
                  if (zoom > 1) setPan({ x: g.px + dx, y: g.py + dy })
                }}
                onPointerUp={(e) => {
                  const g = gesture.current
                  pointers.current.delete(e.pointerId)
                  if (pointers.current.size === 0) {
                    // vuốt ngang để chuyển ảnh khi chưa phóng
                    if (g && zoom <= 1 && !g.dist) {
                      const dx = e.clientX - g.x
                      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - g.y)) go(dx < 0 ? 1 : -1)
                    }
                    gesture.current = null
                  }
                }}
                onPointerCancel={(e) => {
                  pointers.current.delete(e.pointerId)
                  gesture.current = null
                }}
              >
                {!loaded && !failed && <span className="absolute size-8 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden />}
                {failed ? (
                  <div className="flex flex-col items-center gap-2 text-white/75">
                    <BongIcon name="image-off" size={48} />
                    <span className="text-300">{t('imageError')}</span>
                  </div>
                ) : (
                  <img
                    key={img.src}
                    src={img.src}
                    alt={img.alt}
                    draggable={false}
                    onLoad={() => setLoaded(true)}
                    onError={() => setFailed(true)}
                    style={{
                      transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rot}deg) scaleX(${flip ? -1 : 1})`,
                      transition: gesture.current ? 'none' : 'transform 160ms cubic-bezier(.33,0,.1,1), opacity 160ms',
                      opacity: loaded ? 1 : 0,
                    }}
                    className="max-h-[calc(100%-32px)] max-w-[calc(100%-112px)] origin-center object-contain will-change-transform"
                  />
                )}
              </div>
              {canPrev && (
                <button type="button" aria-label={t('prevImage')} onClick={() => go(-1)} className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-black/45 text-white outline-none hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white">
                  <BongIcon name="chevron-left" size={24} />
                </button>
              )}
              {canNext && (
                <button type="button" aria-label={t('nextImage')} onClick={() => go(1)} className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-black/45 text-white outline-none hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white">
                  <BongIcon name="chevron-right" size={24} />
                </button>
              )}
            </div>

            {(img.caption || (thumbnails && n > 1)) && (
              <footer className="flex shrink-0 flex-col items-center gap-2 px-3 pt-1 pb-3">
                {img.caption && <div className="max-w-3xl text-center text-300 text-white/85">{img.caption}</div>}
                {thumbnails && n > 1 && (
                  <div data-thumbs className="bong-scroll flex max-w-full gap-1.5 overflow-x-auto p-1" role="tablist" aria-label={t('imageViewer')}>
                    {images.map((im, i) => (
                      <button
                        key={i}
                        type="button"
                        role="tab"
                        aria-selected={i === index}
                        aria-label={t('imageOf', i + 1, n) + ': ' + im.alt}
                        tabIndex={i === index ? 0 : -1}
                        ref={(el) => {
                          if (el && i === index) el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
                        }}
                        onClick={() => onIndexChange(i)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                            e.preventDefault()
                            go(e.key === 'ArrowRight' ? 1 : -1)
                            requestAnimationFrame(() => (e.currentTarget.parentElement?.querySelector('[aria-selected=true]') as HTMLElement | null)?.focus())
                          }
                        }}
                        className={cn(
                          'h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded border-2 bg-white/10 p-0 opacity-60 outline-none transition hover:opacity-100 focus-visible:ring-2 focus-visible:ring-white',
                          i === index ? 'border-white opacity-100' : 'border-transparent',
                        )}
                      >
                        <img src={im.thumb ?? im.src} alt="" loading="lazy" className="size-full object-cover" draggable={false} />
                      </button>
                    ))}
                  </div>
                )}
              </footer>
            )}
          </>
        )}
      </DialogContent>
    </UIDialog>
  )
}
