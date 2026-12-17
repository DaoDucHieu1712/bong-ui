/** Thang đo cho biểu đồ — thuần, test được */

/** Bước “đẹp” (1, 2, 2.5, 5 × 10ⁿ) và các mốc trục bao trùm [min, max] */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1]
  if (min === max) {
    if (min === 0) return [0, 1]
    ;[min, max] = min > 0 ? [0, min] : [min, 0]
  }
  const raw = (max - min) / Math.max(1, count)
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const out: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(10))
  return out
}

/** Thang tuyến tính domain → range */
export const linear = (d0: number, d1: number, r0: number, r1: number) => (v: number) => (d1 === d0 ? r0 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0))

/** Dải (band) cho n hạng mục: vị trí đầu, độ rộng mỗi dải */
export function band(n: number, start: number, end: number, padding = 0.2) {
  const step = (end - start) / Math.max(1, n)
  return { step, at: (i: number) => start + i * step, inner: step * (1 - padding), offset: (step * padding) / 2 }
}

/**
 * Đường hình cột: đầu dữ liệu bo r, gốc vuông. Hỗ trợ cả cột âm (bo ở phía âm).
 * horizontal: cột nằm ngang (gốc bên trái).
 */
export function barPath(x: number, y: number, w: number, h: number, r: number, dir: 'up' | 'down' | 'right' | 'left'): string {
  if (w <= 0 || h <= 0) return ''
  const rr = Math.min(r, dir === 'up' || dir === 'down' ? w / 2 : h / 2, dir === 'up' || dir === 'down' ? h : w)
  switch (dir) {
    case 'up':
      return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
    case 'down':
      return `M${x},${y}V${y + h - rr}Q${x},${y + h} ${x + rr},${y + h}H${x + w - rr}Q${x + w},${y + h} ${x + w},${y + h - rr}V${y}Z`
    case 'right':
      return `M${x},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h - rr}Q${x + w},${y + h} ${x + w - rr},${y + h}H${x}Z`
    case 'left':
      return `M${x + w},${y}H${x + rr}Q${x},${y} ${x},${y + rr}V${y + h - rr}Q${x},${y + h} ${x + rr},${y + h}H${x + w}Z`
  }
}

/** Cung donut từ góc a0 → a1 (radian, 0 = 12 giờ, chiều kim đồng hồ) */
export function arcPath(cx: number, cy: number, r: number, ri: number, a0: number, a1: number): string {
  const full = a1 - a0 >= Math.PI * 2 - 1e-6
  if (full) a1 = a0 + Math.PI * 2 - 1e-4
  const p = (rad: number, a: number) => [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]
  const large = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = p(r, a0)
  const [x1, y1] = p(r, a1)
  const [x2, y2] = p(ri, a1)
  const [x3, y3] = p(ri, a0)
  return `M${x0},${y0}A${r},${r} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${ri},${ri} 0 ${large} 0 ${x3},${y3}Z`
}

/** Màu chuỗi thứ i — thứ tự cố định, không quay vòng (chuỗi thứ 9+ phải gộp “Khác”) */
export const seriesColor = (i: number) => `var(--bong-series-${Math.min(8, i + 1)})`
/** Màu tuần tự cho giá trị t ∈ [0, 1] (7 bậc) */
export const seqColor = (t: number) => `var(--bong-seq-${Math.max(1, Math.min(7, Math.round(t * 6) + 1))})`

/** Rút gọn số trên trục: 12.500.000 → 12,5 tr (vi) / 12.5M (en) */
export function compactAxis(v: number, locale = 'vi-VN'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(v)
}
