import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useLatest } from '../hooks'

/**
 * Panel nổi đặt tại (x, y), tự kẹp trong khung nhìn; đóng khi bấm ra ngoài.
 * Bấm vào popup con (danh sách Select, lịch…) có data-bong-popup không tính là “ra ngoài”.
 */
export function usePlacedPanel(x: number, y: number, onClose: () => void) {
  const el = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<CSSProperties>({ left: x, top: y, visibility: 'hidden' })
  useLayoutEffect(() => {
    const r = el.current?.getBoundingClientRect()
    if (!r) return
    setStyle({ left: Math.max(8, Math.min(x, window.innerWidth - r.width - 8)), top: Math.max(8, Math.min(y, window.innerHeight - r.height - 8)), visibility: 'visible' })
  }, [x, y])
  const close = useLatest(onClose)
  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (el.current && !el.current.contains(t) && !t.closest?.('[data-bong-popup]')) close.current()
    }
    document.addEventListener('mousedown', down, true)
    return () => document.removeEventListener('mousedown', down, true)
  }, [])
  return { el, style }
}
