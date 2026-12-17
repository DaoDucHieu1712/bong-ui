// ───────────────────────── Code 128 (bộ B) → danh sách thanh
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ')

/** Trả về các thanh { x, w } (đơn vị module) và tổng chiều rộng */
export function code128(text: string): { bars: { x: number; w: number }[]; width: number } | null {
  const vals: number[] = [104]
  for (const ch of text) {
    const c = ch.charCodeAt(0)
    if (c < 32 || c > 126) return null
    vals.push(c - 32)
  }
  let sum = 104
  for (let i = 1; i < vals.length; i++) sum += vals[i] * i
  vals.push(sum % 103, 106)
  const bars: { x: number; w: number }[] = []
  let x = 10 // quiet zone
  for (const v of vals) {
    const p = C128[v]
    for (let i = 0; i < p.length; i++) {
      const w = Number(p[i])
      if (i % 2 === 0) bars.push({ x, w })
      x += w
    }
  }
  return { bars, width: x + 10 }
}

// ───────────────────────── HTML an toàn cho renderer html
const ALLOWED_TAGS = new Set(['B', 'I', 'STRONG', 'EM', 'U', 'S', 'SPAN', 'DIV', 'P', 'BR', 'A', 'SMALL', 'MARK', 'SUB', 'SUP', 'CODE', 'UL', 'OL', 'LI', 'IMG'])
const ALLOWED_ATTRS = new Set(['class', 'style', 'href', 'src', 'alt', 'title', 'target', 'width', 'height'])
/** Lọc HTML cho ô DataGrid (renderer 'html'): rộng hơn sanitizeHtml của RichText — cho class / style an toàn / img */
export function sanitizeCellHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return html.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]!)
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const walk = (el: Element) => {
    Array.from(el.children).forEach((child) => {
      if (!ALLOWED_TAGS.has(child.tagName)) {
        child.replaceWith(...Array.from(child.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE))
        return
      }
      Array.from(child.attributes).forEach((a) => {
        const name = a.name.toLowerCase()
        const val = a.value.trim()
        if (!ALLOWED_ATTRS.has(name)) child.removeAttribute(a.name)
        else if ((name === 'href' && !/^(https?:|mailto:|#|\/)/i.test(val)) || (name === 'src' && !/^(https?:|data:image\/|\/)/i.test(val))) child.removeAttribute(a.name)
        else if (name === 'style' && /expression|url\s*\(|javascript:/i.test(val)) child.removeAttribute(a.name)
      })
      if (child.tagName === 'A') child.setAttribute('rel', 'noopener noreferrer')
      walk(child)
    })
  }
  const root = doc.body.firstElementChild!
  walk(root)
  return root.innerHTML
}

// ───────────────────────── parse lỏng (dán / nhập file)
/** "1.250.000", "1,250,000.5", "1,5", "35%", "1.250.000 ₫" → number */
export function parseNumberLoose(input: unknown, locale = 'vi-VN'): number | null {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null
  let s = String(input ?? '').trim()
  if (!s) return null
  const pct = s.endsWith('%')
  s = s.replace(/[\s ₫đ$€%]|VND|USD/gi, '')
  const neg = /^\(.*\)$/.test(s) || s.startsWith('-')
  s = s.replace(/[()\-+]/g, '')
  const dots = (s.match(/\./g) ?? []).length
  const commas = (s.match(/,/g) ?? []).length
  const viLike = locale.startsWith('vi') || locale.startsWith('de') || locale.startsWith('id') || locale.startsWith('fr')
  if (dots && commas) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (commas) {
    s = commas > 1 || (!viLike && /^\d{1,3}(,\d{3})+$/.test(s)) ? s.replace(/,/g, '') : s.replace(',', '.')
  } else if (dots) {
    if (dots > 1 || (viLike && /^\d{1,3}(\.\d{3})+$/.test(s))) s = s.replace(/\./g, '')
  }
  if (!/^\d*\.?\d+(e[+-]?\d+)?$/i.test(s) && !/^\d+\.?$/.test(s)) return null
  let n = Number(s)
  if (Number.isNaN(n)) return null
  if (neg) n = -n
  return pct ? n / 100 : n
}

/** "11/12/2026", "2026-12-11", "11-12-2026 08:30", Date → Date */
export function parseDateLoose(input: unknown): Date | null {
  if (input instanceof Date) return Number.isNaN(+input) ? null : input
  if (typeof input === 'number') return excelSerialToDate(input)
  const s = String(input ?? '').trim()
  if (!s) return null
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:[ T](\d{1,2}):(\d{2}))?/)
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
    const d = new Date(y, Number(m[2]) - 1, Number(m[1]), Number(m[4] ?? 0), Number(m[5] ?? 0))
    return d.getMonth() === Number(m[2]) - 1 ? d : null
  }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0))
  const d = new Date(s)
  return Number.isNaN(+d) ? null : d
}

export const excelSerialToDate = (n: number) => {
  if (!Number.isFinite(n)) return null
  const ms = Math.round((n - 25569) * 86400000)
  const utc = new Date(ms)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), utc.getUTCHours(), utc.getUTCMinutes())
}
export const dateToExcelSerial = (d: Date) => (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) / 86400000) + 25569

export function parseBoolLoose(input: unknown): boolean | null {
  if (typeof input === 'boolean') return input
  const s = String(input ?? '').trim().toLowerCase()
  if (['1', 'true', 'x', 'có', 'co', 'yes', 'y', 'đúng', 'dung', '✓', 'v'].includes(s)) return true
  if (['0', 'false', 'không', 'khong', 'no', 'n', 'sai', '', '-', '—'].includes(s)) return false
  return null
}

/** TSV (Excel clipboard) → mảng 2 chiều, hỗ trợ ô có dấu ngoặc kép / xuống dòng */
export function parseDelimited(text: string, delimiter?: string): string[][] {
  const d = delimiter ?? detectDelimiter(text)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"' && cell === '') q = true
    else if (c === d) { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  while (rows.length && rows[rows.length - 1].every((x) => x === '')) rows.pop()
  return rows
}
export function detectDelimiter(text: string) {
  const line = text.split(/\r?\n/, 1)[0] ?? ''
  const counts = ['\t', ';', ','].map((d) => [d, line.split(d).length] as const)
  counts.sort((a, b) => b[1] - a[1])
  return counts[0][1] > 1 ? counts[0][0] : '\t'
}

/** Đo chữ (autosize cột) */
let ctx: CanvasRenderingContext2D | null = null
export function measureText(text: string, font: string) {
  if (!ctx) ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return text.length * 7
  ctx.font = font
  return ctx.measureText(text).width
}

export function debounce<F extends (...a: any[]) => void>(fn: F, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined
  const d = (...a: Parameters<F>) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...a), ms)
  }
  d.cancel = () => clearTimeout(t)
  return d
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
