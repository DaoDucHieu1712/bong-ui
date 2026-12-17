export type DateRange = [Date | null, Date | null]

export interface RangePreset {
  /** Khoá chuỗi dịch (dùng thay label khi có BongProvider) */
  labelKey?: string
  key: string
  label: string
  /** Trả về [from, to] tính theo ngày hiện tại */
  range: (today: Date) => [Date, Date]
}

export interface CalendarCell {
  date: Date
  inMonth: boolean
  key: string
}

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate())

export const isSameDay = (a?: Date | null, b?: Date | null): boolean =>
  !!a && !!b &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

/** Số thứ tự tháng tuyệt đối (năm*12 + tháng) để so sánh / điều hướng dễ */
export const toMonthIndex = (d: Date): number => d.getFullYear() * 12 + d.getMonth()
export const fromMonthIndex = (idx: number) => ({ year: Math.floor(idx / 12), month: idx % 12 })

/** Lưới 6 tuần x 7 ngày, bắt đầu theo weekStartsOn (1 = Thứ 2) */
export function buildMonthGrid(year: number, month: number, weekStartsOn: 0 | 1 = 1): CalendarCell[] {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() - weekStartsOn + 7) % 7
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(year, month, 1 - offset + i)
    return {
      date,
      inMonth: date.getMonth() === month,
      key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
    }
  })
}

const pad = (n: number) => String(n).padStart(2, '0')
export const formatDate = (d: Date): string =>
  `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`

export const WEEKDAY_LABELS_MON_FIRST = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export const defaultPresets: RangePreset[] = [
  {
    key: 'today',
    label: 'Hôm nay',
    labelKey: 'preset_today',
    range: (t) => [startOfDay(t), startOfDay(t)],
  },
  {
    key: 'last3Days',
    label: '3 ngày gần nhất',
    labelKey: 'preset_last3',
    // Tính cả hôm nay: hôm kia → hôm nay
    range: (t) => [new Date(t.getFullYear(), t.getMonth(), t.getDate() - 2), startOfDay(t)],
  },
  {
    key: 'thisWeek',
    label: 'Tuần này',
    labelKey: 'preset_thisWeek',
    // Thứ 2 → Chủ nhật
    range: (t) => {
      const diff = (t.getDay() + 6) % 7
      const mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() - diff)
      return [mon, new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6)]
    },
  },
  {
    key: 'thisMonth',
    label: 'Tháng này',
    labelKey: 'preset_thisMonth',
    range: (t) => [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)],
  },
  {
    key: 'lastMonth',
    label: 'Tháng trước',
    labelKey: 'preset_lastMonth',
    range: (t) => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)],
  },
  {
    key: 'thisQuarter',
    label: 'Quý này',
    labelKey: 'preset_thisQuarter',
    range: (t) => {
      const q = Math.floor(t.getMonth() / 3)
      return [new Date(t.getFullYear(), q * 3, 1), new Date(t.getFullYear(), q * 3 + 3, 0)]
    },
  },
  {
    key: 'thisYear',
    label: 'Năm nay',
    labelKey: 'preset_thisYear',
    range: (t) => [new Date(t.getFullYear(), 0, 1), new Date(t.getFullYear(), 11, 31)],
  },
]
