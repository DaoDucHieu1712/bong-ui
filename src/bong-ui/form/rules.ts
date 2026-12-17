/** Quy tắc kiểm tra dữ liệu form — thuần, dùng được cả ở server (Node) */

export type SyncRule =
  | { type: 'required'; message?: string }
  | { type: 'min' | 'max'; value: number; message?: string }
  | { type: 'minLength' | 'maxLength'; value: number; message?: string }
  | { type: 'minItems' | 'maxItems'; value: number; message?: string }
  | { type: 'pattern'; value: RegExp | string; message: string }
  | { type: 'email' | 'phoneVN' | 'cccd' | 'taxCode' | 'url' | 'integer'; message?: string }
  /** Phải bằng giá trị trường khác (xác nhận mật khẩu) */
  | { type: 'match'; field: string; message?: string }
  /** Trả về chuỗi lỗi (hoặc false) khi sai */
  | { type: 'custom'; validate: (value: any, values: any) => string | boolean | undefined | null; message?: string }
export type AsyncRule = {
  type: 'async'
  /** Trả về chuỗi lỗi, hoặc rỗng khi hợp lệ. `signal` bị huỷ khi người dùng gõ tiếp */
  validate: (value: any, values: any, signal: AbortSignal) => Promise<string | undefined | null>
  debounce?: number
}
export type Rule = SyncRule | AsyncRule

export const isEmptyValue = (v: unknown) =>
  v === undefined || v === null || v === false || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0) || (typeof v === 'number' && Number.isNaN(v))

/** Đọc / ghi theo đường dẫn "contacts.0.email" */
export function getPath(obj: any, path: string): any {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
}
export function setPath<T>(obj: T, path: string, value: any): T {
  const keys = path.split('.')
  const root: any = Array.isArray(obj) ? [...(obj as any)] : { ...(obj as any) }
  let cur = root
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value
    else {
      const next = cur[k]
      cur[k] = Array.isArray(next) ? [...next] : next && typeof next === 'object' && !(next instanceof Date) ? { ...next } : /^\d+$/.test(keys[i + 1]) ? [] : {}
      cur = cur[k]
    }
  })
  return root
}
/** "contacts.2.email" → "contacts.*.email" (để tra quy tắc của field trong mảng) */
export const wildcard = (path: string) => path.replace(/\.\d+(?=\.|$)/g, '.*')

const RE = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phoneVN: /^(0|\+?84)(3|5|7|8|9)\d{8}$/,
  cccd: /^\d{12}$/,
  taxCode: /^\d{10}(-?\d{3})?$/,
  url: /^https?:\/\/[^\s/$.?#].[^\s]*$/i,
  integer: /^-?\d+$/,
}
type MsgFn = (r: any, label: string) => string
const VI: Record<string, MsgFn> = {
  required: (_r, l) => `${l} là bắt buộc`,
  min: (r, l) => `${l} tối thiểu ${r.value.toLocaleString('vi-VN')}`,
  max: (r, l) => `${l} tối đa ${r.value.toLocaleString('vi-VN')}`,
  minLength: (r, l) => `${l} cần ít nhất ${r.value} ký tự`,
  maxLength: (r, l) => `${l} tối đa ${r.value} ký tự`,
  minItems: (r, l) => `${l}: chọn ít nhất ${r.value} mục`,
  maxItems: (r, l) => `${l}: tối đa ${r.value} mục`,
  email: () => 'Email không hợp lệ',
  phoneVN: () => 'Số điện thoại không hợp lệ (10 số, bắt đầu 03/05/07/08/09)',
  cccd: () => 'CCCD gồm đúng 12 chữ số',
  taxCode: () => 'Mã số thuế gồm 10 hoặc 13 chữ số',
  url: () => 'Đường dẫn phải bắt đầu bằng http:// hoặc https://',
  integer: () => 'Phải là số nguyên',
  match: () => 'Giá trị không khớp',
  custom: (_r, l) => `${l} không hợp lệ`,
}
const EN: Record<string, MsgFn> = {
  required: (_r, l) => `${l} is required`,
  min: (r, l) => `${l} must be at least ${r.value.toLocaleString('en-US')}`,
  max: (r, l) => `${l} must be at most ${r.value.toLocaleString('en-US')}`,
  minLength: (r, l) => `${l} needs at least ${r.value} characters`,
  maxLength: (r, l) => `${l} allows at most ${r.value} characters`,
  minItems: (r, l) => `${l}: choose at least ${r.value}`,
  maxItems: (r, l) => `${l}: at most ${r.value}`,
  email: () => 'Invalid email address',
  phoneVN: () => 'Invalid Vietnamese phone number (10 digits, starting 03/05/07/08/09)',
  cccd: () => 'Citizen ID must have exactly 12 digits',
  taxCode: () => 'Tax code must have 10 or 13 digits',
  url: () => 'URL must start with http:// or https://',
  integer: () => 'Must be a whole number',
  match: () => 'Values do not match',
  custom: (_r, l) => `${l} is invalid`,
}
/** Thông báo mặc định theo ngôn ngữ — thêm ngôn ngữ mới: RULE_MESSAGES['ja-JP'] = { … } */
export const RULE_MESSAGES: Record<string, Record<string, MsgFn>> = { 'vi-VN': VI, 'en-US': EN }
const msgsFor = (locale: string) => RULE_MESSAGES[locale] ?? RULE_MESSAGES[locale.startsWith('en') ? 'en-US' : 'vi-VN']

/** Kiểm tra 1 giá trị theo danh sách quy tắc đồng bộ → lỗi đầu tiên, hoặc undefined */
export function validateSync(value: any, rules: Rule[] | undefined, values: any, label?: string, locale = 'vi-VN'): string | undefined {
  if (!rules?.length) return
  const DEFAULT = msgsFor(locale)
  label ??= locale.startsWith('en') ? 'This field' : 'Trường này'
  const empty = isEmptyValue(value)
  for (const r of rules) {
    if (r.type === 'async') continue
    const msg = r.message ?? DEFAULT[r.type]?.(r, label)
    if (r.type === 'required') {
      if (empty) return msg
      continue
    }
    if (r.type === 'custom') {
      const out = r.validate(value, values)
      if (typeof out === 'string' && out) return out
      if (out === false) return msg
      continue
    }
    if (r.type === 'match') {
      if (!empty && value !== getPath(values, r.field)) return msg
      continue
    }
    if (empty) continue // quy tắc định dạng bỏ qua giá trị rỗng (dùng required để bắt buộc)
    const s = typeof value === 'string' ? value.replace(/\s/g, '') : value
    switch (r.type) {
      case 'min': if (Number(value) < r.value) return msg; break
      case 'max': if (Number(value) > r.value) return msg; break
      case 'minLength': if (String(value).length < r.value) return msg; break
      case 'maxLength': if (String(value).length > r.value) return msg; break
      case 'minItems': if ((value as any[]).length < r.value) return msg; break
      case 'maxItems': if ((value as any[]).length > r.value) return msg; break
      case 'pattern': if (!(typeof r.value === 'string' ? new RegExp(r.value) : r.value).test(String(value))) return msg; break
      default: if (!RE[r.type as keyof typeof RE].test(String(s))) return msg
    }
  }
}
export const asyncRules = (rules?: Rule[]) => (rules ?? []).filter((r): r is AsyncRule => r.type === 'async')
export const isRequired = (rules?: Rule[]) => !!rules?.some((r) => r.type === 'required')

/**
 * Đọc tệp quy tắc dùng chung với server (server/contracts/*.rules.json):
 * const { rules, labels } = ruleContract(json)  →  useBongForm({ rules, labels, … })
 */
export function ruleContract(json: { labels?: Record<string, string>; rules: Record<string, any[]> }): { rules: Record<string, Rule[]>; labels: Record<string, string> } {
  return { rules: json.rules as Record<string, Rule[]>, labels: json.labels ?? {} }
}

/**
 * ASP.NET ValidationProblemDetails ({ errors: { Title: ["…"] } }) → lỗi cho BongForm / useBongForm.
 * Tên trường PascalCase / "Items[0].Name" được đổi về "items.0.name".
 */
export function fromProblemDetails(problem: { title?: string; detail?: string; errors?: Record<string, string[] | string> } | null | undefined): { errors?: Record<string, string>; message?: string } {
  if (!problem) return {}
  const errors: Record<string, string> = {}
  for (const [k, v] of Object.entries(problem.errors ?? {})) {
    const key = k
      .replace(/\[(\d+)\]/g, '.$1')
      .split('.')
      .map((p) => (p ? p[0].toLowerCase() + p.slice(1) : p))
      .join('.')
    errors[key || '_'] = Array.isArray(v) ? v[0] : v
  }
  return { errors: Object.keys(errors).length ? errors : undefined, message: problem.detail ?? (Object.keys(errors).length ? undefined : problem.title) }
}
