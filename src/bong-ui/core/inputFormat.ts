/** Logic thuần cho các ô nhập có định dạng — tách khỏi UI để test được */

// ─────────────────────────── Số / tiền / phần trăm
export interface NumberFormatOptions {
  locale?: string
  /** Số chữ số thập phân tối đa */
  decimals?: number
  allowNegative?: boolean
}

export function separators(locale = 'vi-VN') {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234567.5)
  return { group: parts.find((p) => p.type === 'group')?.value ?? ',', decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.' }
}

/** Hậu tố viết tắt kiểu Việt: 5k, 2tr / 2m, 1ty / 1tỷ / 1b */
const SCALES: [RegExp, number][] = [
  [/(tỷ|ty|ti|b)$/i, 1e9],
  [/(triệu|trieu|tr|m)$/i, 1e6],
  [/(nghìn|nghin|ngàn|ngan|k)$/i, 1e3],
]

/**
 * Chuỗi người dùng gõ → số. Chấp nhận dấu phân tách của locale, hậu tố k / tr / tỷ.
 * Trả `null` nếu rỗng, `NaN` nếu không đọc được.
 */
export function parseNumber(text: string, opts: NumberFormatOptions = {}): number | null {
  const { group, decimal } = separators(opts.locale)
  let s = text.trim().replace(/\s|₫|%|đ|VND/gi, '')
  if (!s || s === '-') return null
  let scale = 1
  for (const [re, k] of SCALES)
    if (re.test(s)) {
      s = s.replace(re, '')
      scale = k
      break
    }
  const neg = s.startsWith('-')
  s = s.replace(/^-/, '')
  // bỏ dấu nhóm, đổi dấu thập phân về '.'
  s = s.split(group).join('')
  if (decimal !== '.') s = s.replace(decimal, '.')
  if (!/^\d*\.?\d*$/.test(s) || s === '.') return NaN
  const n = Number(s) * scale * (neg && opts.allowNegative !== false ? -1 : 1)
  return Number.isFinite(n) ? n : NaN
}

/** Định dạng phần đang gõ: giữ nguyên phần thập phân dở dang ("12,") */
export function formatTyping(text: string, opts: NumberFormatOptions = {}): string {
  const { group, decimal } = separators(opts.locale)
  const decimals = opts.decimals ?? 0
  let s = text.replace(/\s/g, '')
  const neg = opts.allowNegative !== false && s.startsWith('-')
  s = s.replace(/-/g, '')
  // gõ '.' khi locale dùng ',' thập phân → coi là dấu thập phân nếu được phép và chưa có
  const decIdx = s.indexOf(decimal)
  let intPart = decIdx >= 0 ? s.slice(0, decIdx) : s
  let frac = decIdx >= 0 ? s.slice(decIdx + 1) : null
  intPart = intPart.split(group).join('').replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  if (frac !== null) frac = decimals > 0 ? frac.replace(/\D/g, '').slice(0, decimals) : null
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, group)
  return (neg ? '-' : '') + grouped + (frac !== null ? decimal + frac : '')
}

export function formatNumber(n: number | null | undefined, opts: NumberFormatOptions = {}): string {
  if (n === null || n === undefined || Number.isNaN(n)) return ''
  return new Intl.NumberFormat(opts.locale ?? 'vi-VN', { maximumFractionDigits: opts.decimals ?? 0, minimumFractionDigits: 0 }).format(n)
}

/**
 * Vị trí con trỏ sau khi định dạng lại: giữ nguyên số ký tự có nghĩa (chữ số + dấu thập phân) đứng trước con trỏ.
 * Con trỏ ở cuối → giữ ở cuối.
 */
export function caretAfterFormat(prevText: string, prevCaret: number, nextText: string, decimal = ','): number {
  if (prevCaret >= prevText.length) return nextText.length
  const sig = (c: string) => /\d/.test(c) || c === decimal
  const before = [...prevText.slice(0, prevCaret)].filter(sig).length
  if (before === 0) return nextText.startsWith('-') ? 1 : 0
  let seen = 0
  for (let i = 0; i < nextText.length; i++) {
    if (sig(nextText[i])) seen++
    if (seen === before) return i + 1
  }
  return nextText.length
}

/** Hậu tố gõ tắt đang gõ dở / đã đủ: "5t" (chờ) · "5tr" (đủ) */
export function scaleSuffix(text: string): { base: string; suffix: string; complete: boolean } | null {
  const m = text.trim().match(/^(-?[\d.,\s]*\d[\d.,]*)\s*(k|nghìn|m|tr|triệu|b|ty|tỷ|ti|t|tri|triê|triệ|ngh|nghi|nghì)$/i)
  if (!m) return null
  const s = m[2].toLowerCase()
  return { base: m[1], suffix: m[2], complete: ['k', 'nghìn', 'm', 'tr', 'triệu', 'b', 'ty', 'tỷ', 'ti'].includes(s) }
}

/** 12_500_000_000 → "12,5 tỷ" */
export function readableVND(n: number | null | undefined, locale = 'vi-VN'): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return ''
  const a = Math.abs(n)
  const en = locale.startsWith('en')
  const fmt = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 2 })
  const u = en ? ['B', 'M', 'K'] : [' tỷ', ' triệu', ' nghìn']
  if (a >= 1e9) return `${fmt(n / 1e9)}${u[0]}`
  if (a >= 1e6) return `${fmt(n / 1e6)}${u[1]}`
  if (a >= 1e3) return `${fmt(n / 1e3)}${u[2]}`
  return fmt(n)
}

// ─────────────────────────── Mặt nạ (SĐT, CCCD, MST…)
/** 0 = chữ số · a = chữ cái · * = chữ hoặc số · ký tự khác = cố định */
export const MASKS = {
  phoneVN: '0000 000 000',
  cccd: '000 000 000 000',
  taxCode: '0000000000-000',
  date: '00/00/0000',
  bankAccount: '0000 0000 0000 0000',
  plateVN: '00a-000.00',
} as const
export type MaskPreset = keyof typeof MASKS

const isSlot = (c: string) => c === '0' || c === 'a' || c === '*'
const fits = (slot: string, ch: string) => (slot === '0' ? /\d/.test(ch) : slot === 'a' ? /\p{L}/u.test(ch) : /[\p{L}\d]/u.test(ch))

/** Số ô nhập (không tính ký tự cố định) */
export const maskSlots = (mask: string) => [...mask].filter(isSlot).length

/** Lọc chuỗi gõ / dán thành giá trị thô hợp với mặt nạ */
export function unmask(text: string, mask: string): string {
  const slots = [...mask].filter(isSlot)
  const out: string[] = []
  for (const ch of text) {
    const slot = slots[out.length]
    if (!slot) break
    if (fits(slot, ch)) out.push(slot === 'a' ? ch.toUpperCase() : ch)
  }
  return out.join('')
}

/** Giá trị thô → chuỗi hiển thị; ký tự cố định chỉ thêm khi đã có ký tự phía sau */
export function applyMask(raw: string, mask: string): string {
  let out = ''
  let i = 0
  for (const m of mask) {
    if (i >= raw.length) break
    if (isSlot(m)) out += raw[i++]
    else out += m
  }
  return out
}

/** Vị trí con trỏ trong chuỗi đã định dạng ứng với n ký tự thô */
export function caretForRaw(formatted: string, mask: string, rawCount: number): number {
  if (rawCount <= 0) return 0
  let seen = 0
  for (let i = 0; i < formatted.length; i++) {
    if (isSlot(mask[i])) seen++
    if (seen === rawCount) return i + 1
  }
  return formatted.length
}

// ─────────────────────────── Giờ
/** "930" · "9:30" · "9h30" · "21" · "9pm" · "0930" → "09:30"; null nếu không đọc được */
export function parseTime(text: string): string | null {
  const s = text.trim().toLowerCase().replace(/\s/g, '')
  if (!s) return null
  const pm = /pm$|ch$|chiều$|tối$/.test(s)
  const am = /am$|sa$|sáng$/.test(s)
  const core = s.replace(/(am|pm|sa|ch|sáng|chiều|tối)$/, '')
  let h: number
  let m = 0
  const sep = core.match(/^(\d{1,2})[:h.](\d{0,2})$/)
  if (sep) {
    h = +sep[1]
    m = sep[2] ? +sep[2] : 0
  } else if (/^\d{1,4}$/.test(core)) {
    if (core.length <= 2) h = +core
    else {
      h = +core.slice(0, core.length - 2)
      m = +core.slice(-2)
    }
  } else return null
  if (pm && h < 12) h += 12
  if (am && h === 12) h = 0
  if (h > 23 || m > 59) return null
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
export const timeToMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const minutesToTime = (n: number) => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

// ─────────────────────────── Mật khẩu
export interface PasswordRule { key: string; label: string; test: (p: string) => boolean }
export const passwordRules = (minLength = 8, labels: Partial<Record<'length' | 'case' | 'digit' | 'symbol', string>> = {}): PasswordRule[] => [
  { key: 'length', label: labels.length ?? `Tối thiểu ${minLength} ký tự`, test: (p) => p.length >= minLength },
  { key: 'case', label: labels.case ?? 'Có chữ hoa và chữ thường', test: (p) => /\p{Lu}/u.test(p) && /\p{Ll}/u.test(p) },
  { key: 'digit', label: labels.digit ?? 'Có chữ số', test: (p) => /\d/.test(p) },
  { key: 'symbol', label: labels.symbol ?? 'Có ký tự đặc biệt', test: (p) => /[^\p{L}\d\s]/u.test(p) },
]
/** 0 rỗng · 1 yếu · 2 trung bình · 3 khá · 4 mạnh */
export function passwordStrength(p: string, minLength = 8): 0 | 1 | 2 | 3 | 4 {
  if (!p) return 0
  const passed = passwordRules(minLength).filter((r) => r.test(p)).length
  const common = /^(123456|password|matkhau|qwerty|abc123|111111)/i.test(p) || /^(.)\1+$/.test(p)
  let score = passed + (p.length >= minLength + 4 ? 1 : 0) - (common ? 2 : 0)
  if (p.length < minLength) score = Math.min(score, 1)
  return Math.max(1, Math.min(4, score)) as 1 | 2 | 3 | 4
}

// ─────────────────────────── Màu
export interface HSV { h: number; s: number; v: number }
export function normalizeHex(s: string): string | null {
  let x = s.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(x)) x = x.split('').map((c) => c + c).join('')
  return /^[0-9a-f]{6}$/i.test(x) ? `#${x.toLowerCase()}` : null
}
export function hexToRgb(hex: string): [number, number, number] {
  const x = normalizeHex(hex) ?? '#000000'
  return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)) as [number, number, number]
}
export const rgbToHex = (r: number, g: number, b: number) => `#${[r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`
export function hexToHsv(hex: string): HSV {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  let h = 0
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: Math.round(((h * 60) + 360) % 360), s: max ? d / max : 0, v: max }
}
export function hsvToHex({ h, s, v }: HSV): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return rgbToHex(f(5) * 255, f(3) * 255, f(1) * 255)
}
/** Độ tương phản WCAG giữa 2 màu */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = hexToRgb(hex).map((c) => {
      const x = c / 255
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
