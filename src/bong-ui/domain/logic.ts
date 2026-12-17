/** Logic thuần cho component nghiệp vụ — test được, dùng lại ở server */

// ─────────────── Mức rủi ro (điểm = khả năng × ảnh hưởng, 1–25)
export type RiskLevel = 1 | 2 | 3 | 4 | 5
export const RISK_LEVELS: { level: RiskLevel; min: number; key: string; vi: string; en: string; icon: string }[] = [
  { level: 1, min: 1, key: 'low', vi: 'Thấp', en: 'Low', icon: 'success' },
  { level: 2, min: 5, key: 'medium', vi: 'Trung bình', en: 'Medium', icon: 'info' },
  { level: 3, min: 10, key: 'high', vi: 'Cao', en: 'High', icon: 'warning' },
  { level: 4, min: 15, key: 'critical', vi: 'Nghiêm trọng', en: 'Critical', icon: 'error' },
  { level: 5, min: 20, key: 'extreme', vi: 'Cực kỳ nghiêm trọng', en: 'Extreme', icon: 'shield-error' },
]
export const riskScore = (likelihood: number, impact: number) => likelihood * impact
export function riskLevel(score: number) {
  let hit = RISK_LEVELS[0]
  for (const l of RISK_LEVELS) if (score >= l.min) hit = l
  return hit
}
export const riskStyle = (score: number) => ({ background: `var(--bong-risk-${riskLevel(score).level}-bg)`, color: `var(--bong-risk-${riskLevel(score).level}-fg)` })

// ─────────────── Pivot
export type PivotAggregate = 'sum' | 'count' | 'avg' | 'min' | 'max'
export interface PivotConfig<T> {
  rows: (keyof T & string)[]
  column?: keyof T & string
  value?: keyof T & string
  aggregate: PivotAggregate
}
export interface PivotRow { key: string; depth: number; label: string; path: string[]; values: Record<string, number | null>; total: number | null; leaf: boolean }
export interface PivotResult { columns: string[]; rows: PivotRow[]; columnTotals: Record<string, number | null>; grandTotal: number | null }

function agg(vals: number[], a: PivotAggregate): number | null {
  if (a === 'count') return vals.length
  if (!vals.length) return null
  switch (a) {
    case 'sum': return vals.reduce((s, v) => s + v, 0)
    case 'avg': return vals.reduce((s, v) => s + v, 0) / vals.length
    case 'min': return Math.min(...vals)
    case 'max': return Math.max(...vals)
  }
}
const str = (v: unknown) => (v === null || v === undefined || v === '' ? '(trống)' : String(v))

/**
 * Bảng pivot: nhóm theo nhiều chiều hàng (có dòng tổng phụ ở mỗi cấp), 1 chiều cột, 1 phép tổng hợp.
 * Tổng phụ / tổng cột tính lại từ bản ghi gốc (đúng cả với avg / min / max).
 */
export function pivot<T extends Record<string, any>>(data: T[], cfg: PivotConfig<T>): PivotResult {
  const colOf = (r: T) => (cfg.column ? str(r[cfg.column]) : '∑')
  const columns = [...new Set(data.map(colOf))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }))
  const num = (r: T) => (cfg.value ? Number(r[cfg.value]) : 1)
  const cell = (rs: T[]) => {
    const values: Record<string, number | null> = {}
    for (const c of columns) values[c] = agg(rs.filter((r) => colOf(r) === c).map(num).filter(Number.isFinite), cfg.aggregate)
    return { values, total: agg(rs.map(num).filter(Number.isFinite), cfg.aggregate) }
  }
  const rows: PivotRow[] = []
  const walk = (rs: T[], depth: number, path: string[]) => {
    const dim = cfg.rows[depth]
    const groups = new Map<string, T[]>()
    for (const r of rs) {
      const k = str(r[dim])
      if (!groups.has(k)) groups.set(k, [])
      groups.get(k)!.push(r)
    }
    for (const k of [...groups.keys()].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }))) {
      const p = [...path, k]
      const leaf = depth === cfg.rows.length - 1
      rows.push({ key: p.join('\u0001'), depth, label: k, path: p, leaf, ...cell(groups.get(k)!) })
      if (!leaf) walk(groups.get(k)!, depth + 1, p)
    }
  }
  if (cfg.rows.length) walk(data, 0, [])
  const all = cell(data)
  return { columns, rows, columnTotals: all.values, grandTotal: all.total }
}

// ─────────────── Gantt
const DAY = 86_400_000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export { startOfDay as dayStart }
export const daysBetween = (a: Date, b: Date) => Math.round((+startOfDay(b) - +startOfDay(a)) / DAY)
/** Khoảng hiển thị bao trùm các việc, nới ra đầu / cuối kỳ (tuần / tháng) */
export function ganttRange(tasks: { start: Date; end: Date }[], unit: 'day' | 'week' | 'month'): [Date, Date] {
  if (!tasks.length) {
    const t = startOfDay(new Date())
    return [t, new Date(+t + 30 * DAY)]
  }
  let lo = startOfDay(new Date(Math.min(...tasks.map((t) => +t.start))))
  let hi = startOfDay(new Date(Math.max(...tasks.map((t) => +t.end))))
  if (unit === 'week') {
    lo = new Date(+lo - ((lo.getDay() + 6) % 7) * DAY)
    hi = new Date(+hi + (6 - ((hi.getDay() + 6) % 7)) * DAY)
  } else if (unit === 'month') {
    lo = new Date(lo.getFullYear(), lo.getMonth(), 1)
    hi = new Date(hi.getFullYear(), hi.getMonth() + 1, 0)
  } else {
    lo = new Date(+lo - DAY)
    hi = new Date(+hi + DAY)
  }
  return [lo, hi]
}
/** Việc trễ: đã quá hạn mà chưa xong */
export const isLate = (t: { end: Date; progress?: number }, today = new Date()) => (t.progress ?? 0) < 1 && startOfDay(t.end) < startOfDay(today)

// ─────────────── Kanban
/** Chuyển thẻ `id` sang cột `toColumn` ở vị trí `index` (tính trong cột đích, không kể chính thẻ đó) */
export function moveKanbanItem<T extends { id: string; column: string }>(items: T[], id: string, toColumn: string, index: number): T[] {
  const item = items.find((i) => i.id === id)
  if (!item) return items
  const rest = items.filter((i) => i.id !== id)
  const moved = { ...item, column: toColumn }
  const inTarget = rest.filter((i) => i.column === toColumn)
  const anchor = inTarget[index]
  const at = anchor ? rest.indexOf(anchor) : inTarget.length ? rest.indexOf(inTarget[inTarget.length - 1]) + 1 : rest.length
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}
