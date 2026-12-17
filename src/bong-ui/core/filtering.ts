/** Bộ lọc: điều kiện theo kiểu dữ liệu + nhóm lồng AND / OR */

export type FilterKind = 'text' | 'number' | 'date' | 'boolean' | 'set'

export type FilterOp =
  | 'contains' | 'notContains' | 'equals' | 'notEquals' | 'startsWith' | 'endsWith'
  | 'empty' | 'notEmpty'
  | 'gt' | 'gte' | 'lt' | 'lte' | 'between'
  | 'before' | 'after' | 'on'
  | 'in' | 'notIn'
  | 'isTrue' | 'isFalse'
  | 'notBetween' | 'matches'
  // ngày tương đối (tính theo hôm nay lúc lọc)
  | 'today' | 'yesterday' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'thisYear'
  | 'lastNDays' | 'nextNDays' | 'past' | 'future'

export interface FilterCondition {
  field: string
  op: FilterOp
  value?: any
  value2?: any
  /** tạm tắt điều kiện (giữ lại nhưng không áp dụng) */
  disabled?: boolean
}
export interface FilterGroup {
  logic: 'and' | 'or'
  /** phủ định cả nhóm: NOT (… VÀ …) / NOT (… HOẶC …) */
  not?: boolean
  conditions: (FilterCondition | FilterGroup)[]
}
export const isGroup = (x: FilterCondition | FilterGroup): x is FilterGroup => 'conditions' in x

export const OPS_BY_KIND: Record<FilterKind, FilterOp[]> = {
  text: ['contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', 'in', 'notIn', 'matches', 'empty', 'notEmpty'],
  number: ['equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'between', 'notBetween', 'empty', 'notEmpty'],
  date: ['on', 'before', 'after', 'between', 'notBetween', 'today', 'yesterday', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear', 'lastNDays', 'nextNDays', 'past', 'future', 'empty', 'notEmpty'],
  boolean: ['isTrue', 'isFalse'],
  set: ['in', 'notIn', 'empty', 'notEmpty'],
}
/** Ngày tương đối không cần nhập giá trị */
export const RELATIVE_DATE_OPS: FilterOp[] = ['today', 'yesterday', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear', 'past', 'future']
export const NO_VALUE_OPS: FilterOp[] = ['empty', 'notEmpty', 'isTrue', 'isFalse', ...RELATIVE_DATE_OPS]
/** Phép cần 2 giá trị */
export const RANGE_OPS: FilterOp[] = ['between', 'notBetween']
/** Danh sách nhập tay: "a, b; c" hoặc mảng → mảng chuỗi */
export const listOf = (v: any): string[] => (Array.isArray(v) ? v.map(String) : String(v ?? '').split(/[,;\n]/)).map((x) => x.trim()).filter(Boolean)

const DAY = 86_400_000
/** Khoảng [từ, đến] (mốc 0h, gồm cả 2 đầu) của phép ngày tương đối; tuần bắt đầu thứ Hai */
export function relativeRange(op: FilterOp, n: number, now = new Date()): [number, number] | null {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const at = (y: number, m: number, d: number) => new Date(y, m, d).getTime()
  const y = t.getFullYear()
  const m = t.getMonth()
  const monday = at(y, m, t.getDate() - ((t.getDay() + 6) % 7))
  switch (op) {
    case 'today': return [+t, +t]
    case 'yesterday': return [+t - DAY, +t - DAY]
    case 'thisWeek': return [monday, monday + 6 * DAY]
    case 'lastWeek': return [monday - 7 * DAY, monday - DAY]
    case 'thisMonth': return [at(y, m, 1), at(y, m + 1, 0)]
    case 'lastMonth': return [at(y, m - 1, 1), at(y, m, 0)]
    case 'thisQuarter': { const q = m - (m % 3); return [at(y, q, 1), at(y, q + 3, 0)] }
    case 'thisYear': return [at(y, 0, 1), at(y, 11, 31)]
    case 'lastNDays': return [+t - (Math.max(1, n) - 1) * DAY, +t]
    case 'nextNDays': return [+t, +t + (Math.max(1, n) - 1) * DAY]
    case 'past': return [-Infinity, +t - DAY]
    case 'future': return [+t + DAY, Infinity]
  }
  return null
}

/** Chuẩn hoá để so khớp không dấu, không phân biệt hoa thường */
export const norm = (s: unknown) =>
  String(s ?? '')
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .trim()

const dayOf = (v: any) => {
  if (v == null || v === '') return null
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(+d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}
const isEmpty = (v: any) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)

export interface FieldAccess {
  /** giá trị thô (để so sánh số / ngày / set) */
  raw: (row: any, field: string) => any
  /** chuỗi hiển thị (để so khớp text) */
  text: (row: any, field: string) => string
  kind: (field: string) => FilterKind
}

export function testCondition(c: FilterCondition, row: any, a: FieldAccess): boolean {
  const kind = a.kind(c.field)
  const raw = a.raw(row, c.field)
  switch (c.op) {
    case 'empty': return isEmpty(raw)
    case 'notEmpty': return !isEmpty(raw)
    case 'isTrue': return !!raw
    case 'isFalse': return !raw
    case 'in':
    case 'notIn': {
      if (!Array.isArray(c.value)) {
        const t = norm(a.text(row, c.field))
        const hit = listOf(c.value).some((x) => norm(x) === t)
        return c.op === 'in' ? hit : !hit
      }
      const set: any[] = c.value
      const vals = Array.isArray(raw) ? raw : [raw]
      const keys = vals.map((v) => (isEmpty(v) ? '' : String(v instanceof Date ? dayOf(v) : v)))
      const hit = keys.some((k) => set.map(String).includes(k))
      return c.op === 'in' ? hit : !hit
    }
  }
  if (kind === 'number') {
    if (isEmpty(raw)) return c.op === 'notEquals'
    const n = Number(raw)
    const v = Number(c.value)
    switch (c.op) {
      case 'equals': return n === v
      case 'notEquals': return n !== v
      case 'gt': return n > v
      case 'gte': return n >= v
      case 'lt': return n < v
      case 'lte': return n <= v
      case 'between': return n >= Math.min(v, Number(c.value2)) && n <= Math.max(v, Number(c.value2))
      case 'notBetween': return n < Math.min(v, Number(c.value2)) || n > Math.max(v, Number(c.value2))
    }
  }
  if (kind === 'date') {
    const d = dayOf(raw)
    const rel = relativeRange(c.op, Number(c.value))
    if (rel) return d !== null && d >= rel[0] && d <= rel[1]
    const v = dayOf(c.value)
    if (d === null || v === null) return false
    switch (c.op) {
      case 'on': case 'equals': return d === v
      case 'notEquals': return d !== v
      case 'before': case 'lt': return d < v
      case 'after': case 'gt': return d > v
      case 'gte': return d >= v
      case 'lte': return d <= v
      case 'between': { const v2 = dayOf(c.value2) ?? v; return d >= Math.min(v, v2) && d <= Math.max(v, v2) }
      case 'notBetween': { const v2 = dayOf(c.value2) ?? v; return d < Math.min(v, v2) || d > Math.max(v, v2) }
    }
  }
  if (c.op === 'matches') {
    const re = safeRegex(c.value)
    return !!re && re.test(a.text(row, c.field))
  }
  const t = norm(a.text(row, c.field))
  const v = norm(c.value)
  switch (c.op) {
    case 'contains': return t.includes(v)
    case 'notContains': return !t.includes(v)
    case 'equals': return t === v
    case 'notEquals': return t !== v
    case 'startsWith': return t.startsWith(v)
    case 'endsWith': return t.endsWith(v)
  }
  return true
}

/** RegExp không phân biệt hoa thường; null nếu mẫu sai hoặc quá dài */
export function safeRegex(src: unknown): RegExp | null {
  const s = String(src ?? '')
  if (!s || s.length > 200) return null
  try {
    return new RegExp(s, 'i')
  } catch {
    return null
  }
}

const hasActive = (c: FilterCondition | FilterGroup): boolean => (isGroup(c) ? c.conditions.some(hasActive) : isActive(c))

export function testGroup(g: FilterGroup, row: any, a: FieldAccess): boolean {
  const items = g.conditions.filter(hasActive)
  if (!items.length) return true
  const one = (c: FilterCondition | FilterGroup) => (isGroup(c) ? testGroup(c, row, a) : testCondition(c, row, a))
  const hit = g.logic === 'and' ? items.every(one) : items.some(one)
  return g.not ? !hit : hit
}

/** Điều kiện đã đủ giá trị để áp dụng chưa */
export function isActive(c: FilterCondition) {
  if (c.disabled) return false
  if (NO_VALUE_OPS.includes(c.op)) return true
  if (c.op === 'in' || c.op === 'notIn') return Array.isArray(c.value) || listOf(c.value).length > 0
  if (c.op === 'matches') return !!safeRegex(c.value)
  if (c.op === 'lastNDays' || c.op === 'nextNDays') return Number(c.value) >= 1
  if (RANGE_OPS.includes(c.op)) return !isEmpty(c.value) && !isEmpty(c.value2)
  return !isEmpty(c.value)
}

export function countConditions(g?: FilterGroup | null): number {
  if (!g) return 0
  return g.conditions.reduce((n, c) => n + (isGroup(c) ? countConditions(c) : isActive(c) ? 1 : 0), 0)
}

/** Diễn giải bộ lọc thành câu (hiện trên chip / status bar) */
export function describe(
  g: FilterGroup,
  label: (f: string) => string,
  opLabel: (op: FilterOp) => string,
  fmt: (f: string, v: any) => string,
  words: { and: string; or: string; not: string } = { and: 'VÀ', or: 'HOẶC', not: 'KHÔNG' },
): string {
  const parts = g.conditions.filter(hasActive).map((c) => {
    if (isGroup(c)) return `(${describe(c, label, opLabel, fmt, words)})`
    const op = opLabel(c.op).toLowerCase()
    if (NO_VALUE_OPS.includes(c.op)) return `${label(c.field)} ${op}`
    // nhãn dạng “Trong N ngày qua”: thay N (viết hoa) bằng số ngày
    if (c.op === 'lastNDays' || c.op === 'nextNDays') return `${label(c.field)} ${opLabel(c.op).replace(/\bN\b/, String(c.value)).toLowerCase()}`
    if (c.op === 'in' || c.op === 'notIn') {
      const l = Array.isArray(c.value) ? c.value : listOf(c.value)
      return `${label(c.field)} ${op} [${l.length > 3 || Array.isArray(c.value) ? l.length : l.join(', ')}]`
    }
    if (RANGE_OPS.includes(c.op)) return `${label(c.field)} ${op} ${fmt(c.field, c.value)}–${fmt(c.field, c.value2)}`
    if (c.op === 'matches') return `${label(c.field)} ${op} /${c.value}/`
    return `${label(c.field)} ${op} ${fmt(c.field, c.value)}`
  })
  const text = parts.join(` · ${g.logic === 'and' ? words.and : words.or} · `)
  return g.not ? `${words.not} (${text})` : text
}
