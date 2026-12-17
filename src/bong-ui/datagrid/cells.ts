import type { ComponentType } from 'react'
import { evalAggregate } from '../core/expression'
import type { CellOptions, GridColumn, Row } from './types'

// ───────── formatter theo locale (Globalization) ─────────
const nfCache = new Map<string, Intl.NumberFormat>()
function nf(locale: string, opts: Intl.NumberFormatOptions) {
  const k = locale + JSON.stringify(opts)
  if (!nfCache.has(k)) nfCache.set(k, new Intl.NumberFormat(locale, opts))
  return nfCache.get(k)!
}
const dfCache = new Map<string, Intl.DateTimeFormat>()
function df(locale: string, opts: Intl.DateTimeFormatOptions) {
  const k = locale + JSON.stringify(opts)
  if (!dfCache.has(k)) dfCache.set(k, new Intl.DateTimeFormat(locale, opts))
  return dfCache.get(k)!
}
const DATE: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' }
const DATETIME: Intl.DateTimeFormatOptions = { ...DATE, hour: '2-digit', minute: '2-digit' }
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }

export function compactNumber(n: number, locale = 'vi-VN') {
  if (!locale.startsWith('vi')) return nf(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
  const a = Math.abs(n)
  const f = (x: number) => nf(locale, { maximumFractionDigits: 1 }).format(x)
  if (a >= 1e9) return `${f(n / 1e9)} tỷ`
  if (a >= 1e6) return `${f(n / 1e6)} tr`
  if (a >= 1e3) return `${f(n / 1e3)} N`
  return f(n)
}
/** @deprecated dùng compactNumber */
export const compactVN = (n: number) => compactNumber(n, 'vi-VN')

export const toDate = (v: any): Date | null => {
  if (v == null || v === '') return null
  if (typeof v === 'string' && /^\d{1,2}:\d{2}/.test(v)) {
    const [h, m] = v.split(':').map(Number)
    const d = new Date()
    d.setHours(h, m, 0, 0)
    return d
  }
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(+d) ? null : d
}

const NUMERIC = new Set(['number', 'currency', 'percent', 'progress', 'heat', 'trend', 'rating'])
export const isNumericType = (t?: string) => NUMERIC.has(t ?? '')

export function formatValue(value: any, type: string | undefined, o: CellOptions = {}, locale = 'vi-VN'): string {
  if (value == null || value === '') return ''
  switch (type) {
    case 'number':
    case 'heat':
    case 'rating': {
      if (typeof value !== 'number') return String(value)
      const s = o.compact ? compactNumber(value, locale) : nf(locale, { minimumFractionDigits: o.precision ?? 0, maximumFractionDigits: o.precision ?? 2 }).format(value)
      return `${o.prefix ?? ''}${s}${o.suffix ?? ''}`
    }
    case 'currency': {
      if (typeof value !== 'number') return String(value)
      const cur = o.currency ?? (locale.startsWith('vi') ? 'VND' : 'USD')
      if (o.compact) {
        const sym = nf(locale, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? cur
        return locale.startsWith('vi') ? `${compactNumber(value, locale)} ${sym}` : `${sym}${compactNumber(value, locale)}`
      }
      const prec = o.precision ?? (cur === 'VND' ? 0 : 2)
      return nf(locale, { style: 'currency', currency: cur, minimumFractionDigits: prec, maximumFractionDigits: prec }).format(value)
    }
    case 'percent': {
      if (typeof value !== 'number') return String(value)
      const v = o.ratio === false ? value / 100 : value
      return nf(locale, { style: 'percent', maximumFractionDigits: o.precision ?? 1, minimumFractionDigits: o.precision ?? 0 }).format(v)
    }
    case 'progress':
      return nf(locale, { style: 'percent', maximumFractionDigits: 0 }).format(Number(value) / (o.max ?? 1))
    case 'trend':
      return nf(locale, { signDisplay: 'exceptZero', maximumFractionDigits: o.precision ?? 2 }).format(Number(value))
    case 'date': {
      const d = toDate(value)
      return d ? df(locale, DATE).format(d) : String(value)
    }
    case 'datetime': {
      const d = toDate(value)
      return d ? df(locale, DATETIME).format(d) : String(value)
    }
    case 'time': {
      const d = toDate(value)
      return d ? df(locale, TIME).format(d) : String(value)
    }
    case 'boolean':
    case 'checkbox':
    case 'switch':
      return value ? (locale.startsWith('vi') ? 'Có' : 'Yes') : locale.startsWith('vi') ? 'Không' : 'No'
    case 'badge':
    case 'status':
    case 'tag':
      return o.map?.[String(value)]?.label ?? String(value)
    case 'tags':
      return Array.isArray(value) ? value.join(', ') : String(value)
    case 'user':
      return typeof value === 'object' ? value.name ?? '' : String(value)
    case 'sparkline':
      return Array.isArray(value) ? value.join(' · ') : String(value)
    case 'html':
      return String(value).replace(/<[^>]+>/g, '')
    default:
      return Array.isArray(value) ? value.join(', ') : String(value)
  }
}

/** Tìm nhãn (hoặc đường dẫn) của value trong option phẳng / cây */
export function optionLabel(options: { label: string; value: any; children?: any[] }[], value: any, withPath = false): string | undefined {
  const walk = (list: typeof options, trail: string[]): string | undefined => {
    for (const o of list) {
      if (o.value === value) return withPath ? [...trail, o.label].join(' / ') : o.label
      if (o.children?.length) {
        const hit = walk(o.children, [...trail, o.label])
        if (hit) return hit
      }
    }
  }
  return walk(options, [])
}
/** Tìm value từ nhãn (dán / nhập file) */
export function optionValue(options: { label: string; value: any; children?: any[] }[], text: string): any {
  const n = (s: any) => String(s ?? '').trim().toLocaleLowerCase('vi')
  const t = n(text)
  const walk = (list: typeof options): any => {
    for (const o of list) {
      if (n(o.label) === t || n(o.value) === t) return o.value
      if (o.children?.length) {
        const hit = walk(o.children)
        if (hit !== undefined) return hit
      }
    }
    return undefined
  }
  return walk(options)
}

// ───────── tổng hợp ─────────
export function runAggregate(fn: string, values: any[]): any {
  if (fn === 'count') return values.filter((v) => v !== null && v !== undefined && v !== '').length
  const nums = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))
  if (!nums.length) return undefined
  switch (fn) {
    case 'sum': return nums.reduce((a, b) => a + b, 0)
    case 'avg': return nums.reduce((a, b) => a + b, 0) / nums.length
    case 'min': return Math.min(...nums)
    case 'max': return Math.max(...nums)
  }
}

export function aggregate(rows: Row[], col: GridColumn<any>, getValue: (r: Row) => any, override?: string | null): any {
  if (override === 'none') return undefined
  if (override) return runAggregate(override, rows.map(getValue))
  if (col.aggregateExpression) {
    try { return evalAggregate(col.aggregateExpression, rows) } catch { return undefined }
  }
  const agg = col.aggregate
  if (!agg) return undefined
  if (typeof agg === 'function') return agg(rows, col.key)
  return runAggregate(agg, rows.map(getValue))
}
export const aggFnOf = (col: GridColumn<any>, override?: string | null) =>
  override ?? (typeof col.aggregate === 'string' ? col.aggregate : col.aggregate || col.aggregateExpression ? 'custom' : undefined)

// ───────── heat scale mặc định (ma trận rủi ro 1..25) ─────────
/** Thang màu mức rủi ro — dùng token nên đổi theo theme (sáng / tối / tương phản cao) */
export const RISK_HEAT_SCALE: [number, string, string?][] = [
  [0, 'var(--bong-risk-1-bg)', 'var(--bong-risk-1-fg)'],
  [5, 'var(--bong-risk-2-bg)', 'var(--bong-risk-2-fg)'],
  [10, 'var(--bong-risk-3-bg)', 'var(--bong-risk-3-fg)'],
  [15, 'var(--bong-risk-4-bg)', 'var(--bong-risk-4-fg)'],
  [20, 'var(--bong-risk-5-bg)', 'var(--bong-risk-5-fg)'],
]
export function heatColor(v: number, scale = RISK_HEAT_SCALE) {
  let hit = scale[0]
  for (const s of scale) if (v >= s[0]) hit = s
  return { background: hit[1], color: hit[2] ?? 'inherit' }
}

/** Nội suy màu (color scale) */
export function mixColor(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.replace('#', '').padEnd(6, '0').slice(i - 1, i + 1), 16))
  const [x, y] = [p(a), p(b)]
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, t)))).join(',')})`
}

/** Màu chữ đọc được trên nền "rgb(r,g,b)" / "#rrggbb" (WCAG): đen nhạt hoặc trắng — dùng khi nền ô do thang màu sinh ra */
export function readableText(bg: string): string {
  const m = bg.match(/\d+/g)
  const rgb = bg.startsWith('#') ? [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16)) : (m ?? []).slice(0, 3).map(Number)
  if (rgb.length < 3 || rgb.some(Number.isNaN)) return 'inherit'
  const L = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const lum = 0.2126 * L(rgb[0]) + 0.7152 * L(rgb[1]) + 0.0722 * L(rgb[2])
  return (lum + 0.05) / 0.05 >= 1.05 / (lum + 0.05) ? '#242424' : '#ffffff'
}

// ───────── registry kiểu ô tuỳ biến ─────────
const registry = new Map<string, ComponentType<any>>()
/** registerCell('risk-level', RiskLevelCell) — component nhận props { row, value, column } */
export function registerCell(type: string, component: ComponentType<any>) {
  registry.set(type, component)
}
export const getRegisteredCell = (type?: string) => (type ? registry.get(type) : undefined)
