import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'

export interface BackTopProps {
  /** Vùng cuộn: phần tử, hàm trả phần tử, hoặc bỏ trống = cửa sổ */
  target?: HTMLElement | null | (() => HTMLElement | null)
  /** Hiện khi đã cuộn quá n px. Mặc định 400 */
  visibilityHeight?: number
  /** Vòng tiến độ đọc quanh nút */
  showProgress?: boolean
  /** fixed: góc màn hình (mặc định) · absolute: góc của khung cha (position: relative) */
  position?: 'fixed' | 'absolute'
  /** Khoảng cách tới góc phải-dưới (px). Mặc định [24, 24] */
  offset?: [number, number]
  className?: string
}

/** Nút “Lên đầu trang” nổi, hiện khi cuộn xuống; tôn trọng giảm chuyển động */
export function BongBackTop({ target, visibilityHeight = 400, showProgress = true, position = 'fixed', offset = [24, 24], className }: BackTopProps) {
  const t = useT()
  const [show, setShow] = useState(false)
  const [pct, setPct] = useState(0)
  const [el, setEl] = useState<HTMLElement | Window | null>(null)
  useEffect(() => {
    const r = typeof target === 'function' ? target() : target
    setEl(r ?? window)
  }, [target])
  useEffect(() => {
    if (!el) return
    const on = () => {
      const top = el instanceof Window ? scrollY : el.scrollTop
      const max = el instanceof Window ? document.documentElement.scrollHeight - innerHeight : el.scrollHeight - el.clientHeight
      setShow(top > visibilityHeight)
      setPct(max > 0 ? Math.min(1, top / max) : 0)
    }
    on()
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [el, visibilityHeight])
  const go = () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    el?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    // đưa focus về đầu vùng cuộn để bàn phím đi tiếp từ đầu
    const first = (el instanceof Window ? document.querySelector('main, [role=main], body') : el) as HTMLElement | null
    if (first) {
      if (!first.hasAttribute('tabindex')) first.setAttribute('tabindex', '-1')
      first.focus({ preventScroll: true })
    }
  }
  const C = 2 * Math.PI * 21
  return (
    <button
      type="button"
      aria-label={t('backTop')}
      title={t('backTop')}
      onClick={go}
      tabIndex={show ? 0 : -1}
      aria-hidden={!show || undefined}
      className={cn(
        'z-[var(--bong-z-popover,1000)] grid size-11 cursor-pointer place-items-center rounded-full border border-stroke-2 bg-surface text-fg-2 shadow-8 outline-none transition-[opacity,translate] duration-200 hover:bg-hover hover:text-fg focus-visible:ring-fluent',
        position,
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
        className,
      )}
      style={{ right: offset[0], bottom: offset[1] }}
    >
      {showProgress && (
        <svg aria-hidden viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
          <circle cx="22" cy="22" r="21" fill="none" stroke="var(--bong-brand)" strokeWidth="2" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} strokeLinecap="round" />
        </svg>
      )}
      <BongIcon name="arrow-up" size={18} />
    </button>
  )
}
