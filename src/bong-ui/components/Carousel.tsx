import { Children, useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'

export interface CarouselProps {
  /** Mỗi phần tử con là một trang */
  children: ReactNode
  /** Nhãn của băng chuyền (vd “Ưu đãi nổi bật”) */
  label?: string
  /** Số trang hiện cùng lúc. Mặc định 1 */
  perView?: number
  /** Khoảng cách giữa các trang (px). Mặc định 12 */
  gap?: number
  /** Tự chuyển sau n ms (dừng khi rê chuột / focus, có nút tạm dừng) */
  autoPlay?: number
  /** Từ trang cuối quay về trang đầu. Mặc định true */
  loop?: boolean
  /** dots: chấm · count: “2 / 5” · none */
  indicator?: 'dots' | 'count' | 'none'
  /** Mũi tên: hai bên (overlay) · dưới cùng · ẩn */
  arrows?: 'overlay' | 'bottom' | 'none'
  index?: number
  onIndexChange?: (index: number) => void
  className?: string
}

/**
 * Băng chuyền trang: vuốt / kéo, mũi tên, chấm, ← → khi focus, tự chuyển (dừng khi rê chuột, focus hoặc giảm chuyển động).
 * Trang không hiện bị ẩn khỏi trình đọc màn hình và bàn phím (inert).
 */
export function BongCarousel({ children, label, perView = 1, gap = 12, autoPlay, loop = true, indicator = 'dots', arrows = 'overlay', index: indexProp, onIndexChange, className }: CarouselProps) {
  const t = useT()
  const id = useId()
  const slides = Children.toArray(children)
  const pages = Math.max(1, slides.length - perView + 1)
  const [inner, setInner] = useState(0)
  const index = Math.min(indexProp ?? inner, pages - 1)
  const go = useCallback((i: number) => {
    const n = loop ? (i + pages) % pages : Math.max(0, Math.min(pages - 1, i))
    setInner(n)
    onIndexChange?.(n)
  }, [pages, loop, onIndexChange])
  const [paused, setPaused] = useState(false)
  const [hover, setHover] = useState(false)
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const running = !!autoPlay && !paused && !hover && !reduce && pages > 1
  useEffect(() => {
    if (!running) return
    const h = setTimeout(() => go(index + 1), autoPlay)
    return () => clearTimeout(h)
  }, [running, index, autoPlay, go])

  // kéo / vuốt
  const track = useRef<HTMLDivElement>(null)
  const [dx, setDx] = useState(0)
  const drag = useRef<{ x: number; y: number; w: number; locked?: boolean } | null>(null)

  const canPrev = loop || index > 0
  const canNext = loop || index < pages - 1
  const slideW = `calc((100% - ${gap * (perView - 1)}px) / ${perView})`
  const arrowBtn = (dir: -1 | 1, cls: string) => (
    <button
      type="button"
      aria-controls={id}
      aria-label={dir < 0 ? t('prevSlide') : t('nextSlide')}
      disabled={dir < 0 ? !canPrev : !canNext}
      onClick={() => go(index + dir)}
      className={cn('grid size-9 cursor-pointer place-items-center rounded-full border border-stroke-2 bg-surface text-fg shadow-4 outline-none hover:bg-hover focus-visible:ring-fluent disabled:cursor-not-allowed disabled:opacity-40', cls)}
    >
      <BongIcon name={dir < 0 ? 'chevron-left' : 'chevron-right'} size={18} />
    </button>
  )

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label ?? t('carousel')}
      className={cn('relative', className)}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocusCapture={() => setHover(true)}
      onBlurCapture={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHover(false)}
    >
      <div
        className="overflow-hidden rounded-md outline-none focus-visible:ring-fluent"
        tabIndex={0}
        aria-label={t('slideOf', index + 1, pages)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'ArrowRight') (e.preventDefault(), go(index + 1))
          else if (e.key === 'ArrowLeft') (e.preventDefault(), go(index - 1))
          else if (e.key === 'Home') (e.preventDefault(), go(0))
          else if (e.key === 'End') (e.preventDefault(), go(pages - 1))
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return
          if ((e.target as HTMLElement).closest('button,a,input,select,textarea')) return
          drag.current = { x: e.clientX, y: e.clientY, w: e.currentTarget.clientWidth }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          const mx = e.clientX - d.x
          if (!d.locked && Math.abs(mx) > 6 && Math.abs(mx) > Math.abs(e.clientY - d.y)) {
            d.locked = true
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          if (d.locked) setDx(mx)
        }}
        onPointerUp={() => {
          const d = drag.current
          drag.current = null
          if (d?.locked) {
            if (Math.abs(dx) > d.w * 0.15) go(index + (dx < 0 ? 1 : -1))
            setDx(0)
          }
        }}
        onPointerCancel={() => ((drag.current = null), setDx(0))}
      >
        <div
          id={id}
          ref={track}
          aria-live={running ? 'off' : 'polite'}
          className="flex touch-pan-y select-none"
          style={{
            gap,
            transform: `translateX(calc(${-index} * (${slideW} + ${gap}px) + ${dx}px))`,
            transition: dx || reduce ? 'none' : 'transform 420ms cubic-bezier(.33,0,.1,1)',
          }}
        >
          {slides.map((s, i) => {
            const shown = i >= index && i < index + perView
            return (
              <div
                key={i}
                role="group"
                aria-roledescription="slide"
                aria-label={t('slideOf', i + 1, slides.length)}
                aria-hidden={!shown || undefined}
                inert={!shown || undefined}
                className="shrink-0"
                style={{ width: slideW }}
              >
                {s}
              </div>
            )
          })}
        </div>
      </div>
      {arrows === 'overlay' && pages > 1 && (
        <>
          {arrowBtn(-1, 'absolute top-1/2 left-2 -translate-y-1/2')}
          {arrowBtn(1, 'absolute top-1/2 right-2 -translate-y-1/2')}
        </>
      )}
      {(indicator !== 'none' || arrows === 'bottom' || autoPlay) && pages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-3">
          {autoPlay && !reduce && (
            <button type="button" aria-label={paused ? t('playAuto') : t('pauseAuto')} onClick={() => setPaused((p) => !p)} className="grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-fg-2 outline-none hover:bg-hover focus-visible:ring-fluent">
              <BongIcon name={paused ? 'play' : 'pause'} size={14} strokeWidth={0} className="fill-current" />
            </button>
          )}
          {arrows === 'bottom' && arrowBtn(-1, 'size-8 shadow-none')}
          {indicator === 'dots' && (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: pages }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-controls={id}
                  aria-label={t('goToSlide', i + 1)}
                  aria-current={i === index || undefined}
                  onClick={() => go(i)}
                  className={cn('h-2 cursor-pointer rounded-full border-0 p-0 outline-none transition-all focus-visible:ring-fluent', i === index ? 'w-5 bg-brand' : 'w-2 bg-stroke-accessible hover:bg-fg-2')}
                />
              ))}
            </div>
          )}
          {indicator === 'count' && <span className="text-200 text-fg-2 tabular-nums">{t('slideOf', index + 1, pages)}</span>}
          {arrows === 'bottom' && arrowBtn(1, 'size-8 shadow-none')}
        </div>
      )}
    </section>
  )
}
