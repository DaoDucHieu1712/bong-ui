import { useT, BongPortal } from '../provider/BongProvider'
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { cx, useFloating, useLatest, type Placement } from '../hooks'
import { BongButton } from './Button'

export interface TourStep {
  /** CSS selector / element / hàm. Bỏ trống = card giữa màn hình (bước chào mừng) */
  target?: string | HTMLElement | (() => HTMLElement | null)
  title: string
  content?: ReactNode
  /** Ảnh minh hoạ phía trên card */
  image?: string
  placement?: Placement
  /** Khoảng đệm quanh vùng sáng (px) */
  padding?: number
  /** Bo góc vùng sáng (px) */
  radius?: number
  /** Cho phép bấm vào phần tử đang highlight */
  interactive?: boolean
  /** Chạy trước khi hiển thị bước (vd: mở tab, mở menu) */
  beforeEnter?: () => void | Promise<void>
}
export interface TourHandle { start(i?: number): void; close(): void; next(): void; prev(): void; goTo(i: number): void; reset(): void }
export interface TourProps {
  steps: TourStep[]
  open?: boolean
  onOpenChange?: (open: boolean) => void
  current?: number
  onCurrentChange?: (i: number) => void
  /** normal: card trắng; brand: card xanh thương hiệu (Outlook “What's new”) */
  appearance?: 'normal' | 'brand'
  /** Bấm vùng tối để đóng */
  maskClosable?: boolean
  showProgress?: boolean
  /** Lưu “đã xem” vào localStorage với key này */
  storageKey?: string
  /** Tự mở lần đầu (cần storageKey) */
  autoStart?: boolean
  width?: number
  labels?: Partial<{ next: string; prev: string; skip: string; finish: string; start: string }>
  onFinish?: () => void
  onSkip?: (index: number) => void
  onClose?: () => void
  onStepChange?: (index: number, step: TourStep) => void
  ref?: Ref<TourHandle>
}

const resolve = (s?: TourStep): HTMLElement | null =>
  !s?.target ? null : typeof s.target === 'string' ? document.querySelector<HTMLElement>(s.target) : typeof s.target === 'function' ? s.target() : s.target
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function BongTour({
  steps, open: openProp, onOpenChange, current = 0, onCurrentChange, appearance = 'normal', maskClosable, showProgress = true,
  storageKey, autoStart, width = 320, labels, onFinish, onSkip, onClose, onStepChange, ref,
}: TourProps) {
  const tr = useT()
  const t = { next: tr('tourNext'), prev: tr('tourPrev'), skip: tr('tourSkip'), finish: tr('tourFinish'), start: tr('tourStart'), ...labels }
  const uid = useId().replace(/:/g, '')
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(current)
  const [ready, setReady] = useState(false)
  const [hasTarget, setHasTarget] = useState(false)
  const [spot, setSpot] = useState({ top: 0, left: 0, width: 0, height: 0, radius: 8 })
  const [arrow, setArrow] = useState({ side: 'top', offset: 0 })
  const spotEl = useRef<HTMLDivElement>(null)
  /** neo không có transition — vùng sáng đang animate nên không đo được vị trí đích */
  const anchorEl = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const step = steps[index]
  const brand = appearance === 'brand'
  const { style, placement, update } = useFloating(anchorEl, card, open && hasTarget && ready, { placement: step?.placement ?? 'bottom', offset: 14 })

  const measure = () => {
    const s = steps[idx.current]
    const el = resolve(s)
    setHasTarget(!!el)
    if (!el) return
    const r = el.getBoundingClientRect()
    const pad = s?.padding ?? 6
    setSpot({ top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2, radius: s?.radius ?? 8 })
  }
  const idx = useLatest(index)
  // sau khi vùng sáng đổi → định vị card + mũi nhọn hướng về tâm vùng sáng
  useLayoutEffect(() => {
    if (!open || !ready || !hasTarget) return
    update()
  }, [spot, ready, hasTarget, open])
  useLayoutEffect(() => {
    const c = card.current
    if (!c || !hasTarget) return
    const r = c.getBoundingClientRect()
    const side = placement.split('-')[0]
    setArrow({
      side: side === 'bottom' ? 'top' : side === 'top' ? 'bottom' : side === 'left' ? 'right' : 'left',
      offset: side === 'top' || side === 'bottom' ? Math.max(16, Math.min(r.width - 16, spot.left + spot.width / 2 - r.left)) : Math.max(16, Math.min(r.height - 16, spot.top + spot.height / 2 - r.top)),
    })
  }, [style, placement])

  const show = async (i: number) => {
    const s = steps[i]
    if (!s) return
    setReady(false)
    setIndex(i)
    idx.current = i
    onCurrentChange?.(i)
    await s.beforeEnter?.()
    await sleep(0)
    const el = resolve(s)
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.top < 56 || r.bottom > window.innerHeight - 24) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        await sleep(380)
      }
    }
    measure()
    setReady(true)
    onStepChange?.(i, s)
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }))
  }
  const start = (i = 0) => {
    setOpen(true)
    onOpenChange?.(true)
    show(i)
  }
  const close = () => {
    setOpen(false)
    setReady(false)
    onOpenChange?.(false)
    onClose?.()
  }
  const markSeen = () => {
    if (storageKey) try { localStorage.setItem(storageKey, '1') } catch { /* storage bị chặn */ }
  }
  const isFirst = index === 0
  const isLast = index === steps.length - 1
  const next = () => {
    if (isLast) {
      markSeen()
      onFinish?.()
      close()
    } else show(index + 1)
  }
  const prev = () => !isFirst && show(index - 1)
  const skip = () => {
    markSeen()
    onSkip?.(index)
    close()
  }
  const reset = () => {
    if (storageKey) try { localStorage.removeItem(storageKey) } catch { /* ignore */ }
  }
  useImperativeHandle(ref, () => ({ start, close, next, prev, goTo: (i) => i !== index && show(i), reset }))

  // đồng bộ prop open / current
  useEffect(() => {
    if (openProp === undefined) return
    if (openProp && !open) start(current)
    else if (!openProp && open) close()
  }, [openProp])
  useEffect(() => {
    if (open && current !== index) show(current)
  }, [current])
  useEffect(() => {
    if (autoStart && storageKey) {
      let seen = false
      try { seen = localStorage.getItem(storageKey) === '1' } catch { /* ignore */ }
      if (!seen) {
        const tm = setTimeout(() => start(0), 300)
        return () => clearTimeout(tm)
      }
    }
  }, [])
  const keys = useLatest({ next, prev, skip })
  useEffect(() => {
    if (!open) return
    let raf = 0
    const onView = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') keys.current.skip()
      else if (e.key === 'ArrowRight') keys.current.next()
      else if (e.key === 'ArrowLeft') keys.current.prev()
    }
    window.addEventListener('resize', onView)
    window.addEventListener('scroll', onView, true)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', onView)
      window.removeEventListener('scroll', onView, true)
      document.removeEventListener('keydown', onKey)
      cancelAnimationFrame(raf)
    }
  }, [open])

  if (!open) return null
  const beak = { top: 'top-0', bottom: 'top-full shadow-[1px_1px_1px_rgba(0,0,0,.08)]', left: 'left-0', right: 'left-full' }[arrow.side]
  return <BongPortal>{
    <div className="pointer-events-none fixed inset-0 z-[var(--bong-z-tooltip)] font-sans">
      {/* lớp chặn click + nền tối khi không có target */}
      <div
        className={cx('pointer-events-auto fixed inset-0 transition-colors duration-300', !hasTarget ? 'bg-scrim' : 'bg-transparent', hasTarget && step?.interactive && 'pointer-events-none!')}
        onClick={() => maskClosable && skip()}
      />
      {/* vùng sáng: box-shadow cực lớn tạo mask quanh target */}
      <div
        ref={anchorEl}
        aria-hidden
        hidden={!hasTarget}
        className="pointer-events-none invisible fixed"
        style={{ top: spot.top, left: spot.left, width: spot.width, height: spot.height }}
      />
      <div
        ref={spotEl}
        hidden={!hasTarget}
        className="pointer-events-none fixed shadow-[0_0_0_9999px_rgba(0,0,0,.45)] outline-2 outline-brand transition-[top,left,width,height] duration-300 ease-decel"
        style={{ top: spot.top, left: spot.left, width: spot.width, height: spot.height, borderRadius: spot.radius }}
      />
      {step && ready && (
        <div
          ref={card}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${uid}-title`}
          aria-describedby={`${uid}-body`}
          tabIndex={-1}
          style={{ ...(hasTarget ? style : {}), width }}
          className={cx(
            'pointer-events-auto fixed box-border max-w-[calc(100vw-16px)] rounded-lg p-4 outline-none animate-fade-in',
            brand ? 'bg-brand text-fg-on-brand' : 'bg-surface text-fg',
            hasTarget ? 'shadow-16' : 'top-1/2 left-1/2 -translate-1/2 shadow-64',
          )}
        >
          {hasTarget && (
            <span
              className={cx('absolute size-3 -translate-1/2 rotate-45 shadow-[-1px_-1px_1px_rgba(0,0,0,.06)]', brand ? 'bg-brand' : 'bg-surface', beak)}
              style={arrow.side === 'top' || arrow.side === 'bottom' ? { left: arrow.offset } : { top: arrow.offset }}
            />
          )}
          {step.image && <img src={step.image} alt="" className="-mx-4 -mt-4 mb-3 block w-[calc(100%+32px)] max-w-none rounded-t-lg" />}
          <div className="flex items-start gap-2">
            <h2 id={`${uid}-title`} className="m-0 flex-1 text-400 font-semibold">{step.title}</h2>
            <button
              type="button"
              aria-label={tr('tourClose')}
              onClick={skip}
              className={cx('-me-1 -mt-0.5 grid size-6 cursor-pointer place-items-center rounded border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current', brand ? 'text-fg-on-brand/90 hover:bg-fg-on-brand/15 hover:text-fg-on-brand' : 'text-fg-2 hover:bg-black/6 hover:text-fg')}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <div id={`${uid}-body`} className={cx('mt-1.5 text-300', brand ? 'text-fg-on-brand/90' : 'text-fg-2')}>{step.content}</div>
          <div className="mt-4 flex items-center gap-2">
            {showProgress && steps.length > 1 && (
              <div className="flex flex-col gap-1">
                <span className={cx('text-200 tabular-nums', brand ? 'text-fg-on-brand/90' : 'text-fg-2')}>{index + 1} / {steps.length}</span>
                <span className="flex gap-1" role="tablist" aria-label={tr('tourSteps')}>
                  {steps.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      role="tab"
                      aria-selected={i === index}
                      aria-label={tr('tourStep', i + 1)}
                      onClick={() => i !== index && show(i)}
                      className={cx(
                        'h-1.5 cursor-pointer border-0 p-0 transition-[width,background-color] duration-200 ease-decel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                        i === index ? cx('w-4 rounded-[3px]', brand ? 'bg-fg-on-brand' : 'bg-brand') : cx('w-1.5 rounded-full', brand ? 'bg-fg-on-brand/40' : 'bg-stroke'),
                      )}
                    />
                  ))}
                </span>
              </div>
            )}
            <div className="ms-auto flex gap-1.5">
              {!isLast && (
                <BongButton size="small" appearance="transparent" className={cx('min-w-0', brand && 'text-fg-on-brand/90 enabled:hover:text-fg-on-brand')} onClick={skip}>{t.skip}</BongButton>
              )}
              {!isFirst && (
                <BongButton size="small" className={cx('min-w-0', brand && 'border-white/70 bg-transparent text-fg-on-brand enabled:hover:border-white enabled:hover:bg-fg-on-brand/12')} onClick={prev}>{t.prev}</BongButton>
              )}
              <BongButton size="small" appearance="primary" className={cx('min-w-0', brand && 'bg-fg-on-brand text-brand enabled:hover:bg-brand-subtle')} onClick={next}>
                {isLast ? t.finish : isFirst && !hasTarget ? t.start : t.next}
              </BongButton>
            </div>
          </div>
        </div>
      )}
    </div>}</BongPortal>
}
