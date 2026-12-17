import { BongPortal } from '../provider/BongProvider'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BongMenuList, type MenuItem } from '../components/Menu'
import { useLatest } from '../hooks'

export type PopupItem = MenuItem

/** Menu bật tại toạ độ chuột (context menu) hoặc dưới 1 phần tử (menu tiêu đề cột) */
export function GridPopupMenu({ items, x, y, onSelect, onClose }: { items: PopupItem[]; x: number; y: number; onSelect: (key: string) => void; onClose: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y, visibility: 'hidden' as 'hidden' | 'visible' })
  useLayoutEffect(() => {
    const r = el.current?.getBoundingClientRect()
    if (!r) return
    setPos({
      left: Math.max(8, Math.min(x, window.innerWidth - r.width - 8)),
      top: y + r.height > window.innerHeight - 8 ? Math.max(8, y - r.height) : y,
      visibility: 'visible',
    })
  }, [x, y])
  const close = useLatest(onClose)
  useEffect(() => {
    const outside = (e: Event) => el.current && !el.current.contains(e.target as Node) && close.current()
    const blur = () => close.current()
    document.addEventListener('mousedown', outside, true)
    window.addEventListener('scroll', outside, true)
    window.addEventListener('blur', blur)
    return () => {
      document.removeEventListener('mousedown', outside, true)
      window.removeEventListener('scroll', outside, true)
      window.removeEventListener('blur', blur)
    }
  }, [])
  return <BongPortal>{
    <div onContextMenu={(e) => e.preventDefault()}>
      <BongMenuList
        ref={el}
        items={items}
        className="fixed! z-[1200]! min-w-48 max-w-80"
        style={{ left: pos.left, top: pos.top, visibility: pos.visibility }}
        onSelect={(k) => {
          onSelect(k)
          onClose()
        }}
        onClose={onClose}
      />
    </div>}</BongPortal>
}
