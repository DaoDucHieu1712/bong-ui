// ─────────────── Mention: lưu dạng @[Tên](id) — hiển thị là chip, gửi server lấy danh sách id để gửi thông báo
export interface MentionPerson { id: string; name: string; description?: string }
export type CommentPart = { type: 'text'; text: string } | { type: 'mention'; id: string; name: string }

const MENTION = /@\[([^\]]+)\]\(([^)]+)\)/g

export function parseMentions(text: string): CommentPart[] {
  const out: CommentPart[] = []
  let last = 0
  for (const m of text.matchAll(MENTION)) {
    if (m.index! > last) out.push({ type: 'text', text: text.slice(last, m.index) })
    out.push({ type: 'mention', name: m[1], id: m[2] })
    last = m.index! + m[0].length
  }
  if (last < text.length) out.push({ type: 'text', text: text.slice(last) })
  return out
}
export const mentionIds = (text: string) => [...new Set([...text.matchAll(MENTION)].map((m) => m[2]))]
/** Văn bản thuần (vd. cho email / thông báo đẩy) */
export const plainText = (text: string) => text.replace(MENTION, '@$1')

/** "@ngu" ngay trước con trỏ → { start, query } để mở gợi ý */
export function mentionQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret)
  const m = before.match(/(^|\s)@([\p{L}\p{N}_.]{0,30})$/u)
  return m ? { start: caret - m[2].length - 1, query: m[2] } : null
}

/** Bỏ dấu tiếng Việt để tìm “nguyen” ra “Nguyễn” */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

// ─────────────── Thời gian tương đối
export function relativeTime(d: Date, locale = 'vi-VN', now = new Date()): string {
  const s = Math.round((d.getTime() - now.getTime()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const a = Math.abs(s)
  if (a < 45) return rtf.format(0, 'second')
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour')
  if (a < 7 * 86400) return rtf.format(Math.round(s / 86400), 'day')
  return d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// ─────────────── Lịch sử thay đổi
export interface FieldChange { field: string; label?: string; from: unknown; to: unknown }

const same = (a: unknown, b: unknown): boolean => {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  if (a && b && typeof a === 'object' && typeof b === 'object') return JSON.stringify(a) === JSON.stringify(b)
  return a === b || ((a === null || a === undefined || a === '') && (b === null || b === undefined || b === ''))
}
/** So 2 bản ghi → danh sách trường thay đổi (theo thứ tự `labels` nếu có) */
export function diffObjects(before: Record<string, any>, after: Record<string, any>, labels: Record<string, string> = {}, ignore: string[] = []): FieldChange[] {
  const keys = [...new Set([...Object.keys(labels), ...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter((k) => !ignore.includes(k))
  return keys.filter((k) => !same(before?.[k], after?.[k])).map((k) => ({ field: k, label: labels[k], from: before?.[k], to: after?.[k] }))
}

export type WordDiff = { type: 'same' | 'add' | 'del'; text: string }[]
/** So từng từ (LCS) cho văn bản dài — đủ nhanh tới ~2.000 từ mỗi bên */
export function diffWords(a: string, b: string): WordDiff {
  const A = a.split(/(\s+)/)
  const B = b.split(/(\s+)/)
  const n = A.length
  const m = B.length
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: WordDiff = []
  const push = (type: WordDiff[number]['type'], text: string) => {
    const l = out[out.length - 1]
    if (l && l.type === type) l.text += text
    else out.push({ type, text })
  }
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (A[i] === B[j]) (push('same', A[i]), i++, j++)
    else if (dp[i + 1][j] >= dp[i][j + 1]) push('del', A[i++])
    else push('add', B[j++])
  }
  while (i < n) push('del', A[i++])
  while (j < m) push('add', B[j++])
  return out
}
