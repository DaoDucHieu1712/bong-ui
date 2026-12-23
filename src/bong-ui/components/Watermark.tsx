import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface WatermarkProps {
  /** Dòng chữ (một hoặc nhiều dòng), vd tên người xem + thời điểm */
  text: string | string[]
  children: ReactNode
  /** Góc nghiêng (độ). Mặc định −22 */
  rotate?: number
  /** Khoảng cách giữa các ô lặp [ngang, dọc] (px). Mặc định [160, 120] */
  gap?: [number, number]
  fontSize?: number
  /** Màu chữ. Mặc định xám mờ theo theme */
  color?: string
  /** Lớp phủ cố định toàn màn hình thay vì chỉ trong khung */
  fullscreen?: boolean
  /** Tự vẽ lại nếu lớp phủ bị xoá / sửa qua DevTools. Mặc định true */
  protect?: boolean
  className?: string
}

/**
 * Hình mờ lặp lại (tên người xem, “Bảo mật”, ngày giờ) phủ lên nội dung — răn đe chụp màn hình rò rỉ.
 * Lớp phủ không chặn thao tác (pointer-events: none) và bị ẩn khỏi trình đọc màn hình.
 * Lưu ý: chỉ là răn đe phía giao diện, không thay cho phân quyền.
 */
export function BongWatermark({ text, children, rotate = -22, gap = [160, 120], fontSize = 14, color, fullscreen, protect = true, className }: WatermarkProps) {
  const host = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const [ink, setInk] = useState(color ?? 'rgba(128,128,128,0.18)')
  const lines = Array.isArray(text) ? text : [text]

  // màu theo theme khi không truyền màu
  useEffect(() => {
    if (color) return setInk(color)
    const read = () => {
      const fg = host.current ? getComputedStyle(host.current).getPropertyValue('--bong-fg').trim() : ''
      setInk(fg ? `color-mix(in srgb, ${fg} 14%, transparent)` : 'rgba(128,128,128,0.18)')
    }
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bong-theme', 'class'] })
    return () => mo.disconnect()
  }, [color])

  const url = useMemo(() => {
    const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')
    if (!ctx) return ''
    const font = `${fontSize}px 'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif`
    ctx.font = font
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width))
    const lh = fontSize * 1.4
    const w = tw + gap[0]
    const h = lh * lines.length + gap[1]
    c.width = w * dpr
    c.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.translate(w / 2, h / 2)
    ctx.rotate((rotate * Math.PI) / 180)
    ctx.font = font
    // canvas không hiểu color-mix → vẽ đen rồi để CSS opacity + mix-blend xử lý
    ctx.fillStyle = ink.startsWith('color-mix') ? '#808080' : ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * lh))
    return `url(${c.toDataURL()}) 0 0 / ${w}px ${h}px repeat`
  }, [lines.join('\n'), rotate, gap[0], gap[1], fontSize, ink])

  const opacity = ink.startsWith('color-mix') ? 0.28 : 1
  // chống xoá / sửa lớp phủ: gắn lại chính phần tử đó và khôi phục style
  useEffect(() => {
    const h = host.current
    const node = layer.current
    if (!protect || !h || !node) return
    const style = node.getAttribute('style') ?? ''
    const cls = node.className
    const mo = new MutationObserver(() => {
      if (!node.isConnected || node.parentNode !== h) h.appendChild(node)
      if (node.getAttribute('style') !== style) node.setAttribute('style', style)
      if (node.className !== cls) node.className = cls
      if (node.hidden) node.hidden = false
    })
    mo.observe(h, { childList: true })
    mo.observe(node, { attributes: true })
    return () => mo.disconnect()
  }, [protect, url, opacity])

  return (
    <div ref={host} className={cn('relative', className)}>
      {children}
      <div
        ref={layer}
        aria-hidden
        data-bong-watermark=""
        className={cn('pointer-events-none inset-0 z-[var(--bong-z-toast,9999)] select-none print:block', fullscreen ? 'fixed' : 'absolute')}
        style={{ background: url, opacity }}
      />
    </div>
  )
}
