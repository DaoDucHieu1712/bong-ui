/**
 * Xuất / nhập dữ liệu — không phụ thuộc thư viện ngoài.
 * - XLSX: tự đóng gói Office Open XML (zip STORE + CRC32), có style số / ngày / tiền, header nhiều tầng (merge), freeze header.
 * - Đọc XLSX: giải nén bằng DecompressionStream('deflate-raw') của trình duyệt.
 * - CSV: UTF-8 BOM để Excel mở đúng tiếng Việt.
 * - PDF: mở hộp thoại In của trình duyệt (chọn “Lưu thành PDF”).
 */
import { dateToExcelSerial, downloadBlob, excelSerialToDate, parseDelimited } from './utils'

export type ExportCellKind = 'text' | 'number' | 'integer' | 'currency' | 'percent' | 'date' | 'datetime' | 'boolean'

export interface ExportColumn {
  key: string
  title: string
  width?: number
  kind?: ExportCellKind
  /** Chuỗi định dạng Excel riêng, vd '#,##0.00 "USD"' */
  numFmt?: string
}
export interface ExportHeaderCell {
  title: string
  colspan: number
  rowspan: number
}
export interface ExportRow {
  /** giá trị theo key cột */
  values: Record<string, any>
  /** dòng nhóm / tổng → in đậm, nền xám */
  kind?: 'data' | 'group' | 'summary'
  /** thụt lề (cây / nhóm) */
  level?: number
}
export interface ExportOptions {
  filename: string
  sheetName?: string
  title?: string
  columns: ExportColumn[]
  /** header nhiều tầng; bỏ trống → 1 dòng từ columns */
  headerRows?: ExportHeaderCell[][]
  rows: ExportRow[]
  locale?: string
}

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')

// ───────────────────────── ZIP (STORE)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf: Uint8Array) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function zipStore(files: { name: string; data: string }[]): Blob {
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const f of files) {
    const name = enc.encode(f.name)
    const data = enc.encode(f.data)
    const crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(6, 0x0800, true) // UTF-8 names
    local.setUint16(8, 0, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, data.length, true)
    local.setUint16(26, name.length, true)
    chunks.push(new Uint8Array(local.buffer), name, data)
    const cen = new DataView(new ArrayBuffer(46))
    cen.setUint32(0, 0x02014b50, true)
    cen.setUint16(4, 20, true)
    cen.setUint16(6, 20, true)
    cen.setUint16(8, 0x0800, true)
    cen.setUint32(16, crc, true)
    cen.setUint32(20, data.length, true)
    cen.setUint32(24, data.length, true)
    cen.setUint16(28, name.length, true)
    cen.setUint32(42, offset, true)
    central.push(new Uint8Array(cen.buffer), name)
    offset += 30 + name.length + data.length
  }
  const cenSize = central.reduce((s, c) => s + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, cenSize, true)
  end.setUint32(16, offset, true)
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

// ───────────────────────── XLSX writer
const colName = (i: number) => {
  let s = ''
  i++
  while (i > 0) {
    const m = (i - 1) % 26
    s = String.fromCharCode(65 + m) + s
    i = Math.floor((i - 1) / 26)
  }
  return s
}
// style index: 0 thường, 1 header, 2 số nguyên, 3 số thập phân, 4 ngày, 5 ngày giờ, 6 %, 7 tiền, 8 nhóm (đậm, nền), 9 nhóm-số, 10 tiêu đề lớn, 11+ numFmt riêng
const STYLE_OF: Record<ExportCellKind, number> = { text: 0, number: 3, integer: 2, currency: 7, percent: 6, date: 4, datetime: 5, boolean: 0 }

export function exportXlsx(o: ExportOptions) {
  const cols = o.columns
  const customFmts = [...new Set(cols.map((c) => c.numFmt).filter(Boolean) as string[])]
  const styleFor = (c: ExportColumn, kind: ExportRow['kind']) => {
    if (c.numFmt) return 11 + customFmts.indexOf(c.numFmt) * 2 + (kind && kind !== 'data' ? 1 : 0)
    const s = STYLE_OF[c.kind ?? 'text']
    if (kind && kind !== 'data') return s === 0 ? 8 : 9
    return s
  }
  const headerRows: ExportHeaderCell[][] = o.headerRows?.length ? o.headerRows : [cols.map((c) => ({ title: c.title, colspan: 1, rowspan: 1 }))]
  const rowsXml: string[] = []
  const merges: string[] = []
  let r = 1
  if (o.title) {
    rowsXml.push(`<row r="${r}" ht="24" customHeight="1"><c r="A${r}" t="inlineStr" s="10"><is><t>${esc(o.title)}</t></is></c></row>`)
    if (cols.length > 1) merges.push(`A${r}:${colName(cols.length - 1)}${r}`)
    r += 2
  }
  const headStart = r
  // header nhiều tầng → lưới chiếm chỗ để tính merge
  const occupied: boolean[][] = headerRows.map(() => Array(cols.length).fill(false))
  headerRows.forEach((hr, ri) => {
    const cells: (string | null)[] = Array(cols.length).fill(null)
    let ci = 0
    hr.forEach((h) => {
      while (occupied[ri][ci]) ci++
      const ref = `${colName(ci)}${headStart + ri}`
      cells[ci] = `<c r="${ref}" t="inlineStr" s="1"><is><t>${esc(h.title)}</t></is></c>`
      for (let dr = 0; dr < h.rowspan; dr++) for (let dc = 0; dc < h.colspan; dc++) if (occupied[ri + dr]) occupied[ri + dr][ci + dc] = true
      if (h.colspan > 1 || h.rowspan > 1) merges.push(`${ref}:${colName(ci + h.colspan - 1)}${headStart + ri + h.rowspan - 1}`)
      ci += h.colspan
    })
    // ô nằm trong vùng merge vẫn cần style header để có viền
    const row = cells.map((c, k) => c ?? `<c r="${colName(k)}${headStart + ri}" s="1"/>`)
    rowsXml.push(`<row r="${headStart + ri}">${row.join('')}</row>`)
  })
  r = headStart + headerRows.length
  const freezeRow = r
  for (const row of o.rows) {
    const cells = cols.map((c, ci) => {
      const ref = `${colName(ci)}${r}`
      const v = row.values[c.key]
      const s = styleFor(c, row.kind)
      if (v === null || v === undefined || v === '') return `<c r="${ref}" s="${s}"/>`
      if (v instanceof Date) return `<c r="${ref}" s="${s}"><v>${dateToExcelSerial(v)}</v></c>`
      if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}" s="${s}"><v>${v}</v></c>`
      if (typeof v === 'boolean') return `<c r="${ref}" t="b" s="${s}"><v>${v ? 1 : 0}</v></c>`
      const text = ci === 0 && row.level ? `${'    '.repeat(row.level)}${v}` : String(v)
      return `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(text)}</t></is></c>`
    })
    rowsXml.push(`<row r="${r}"${row.level ? ` outlineLevel="${Math.min(row.level, 7)}"` : ''}>${cells.join('')}</row>`)
    r++
  }
  const colsXml = cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(8, Math.round((c.width ?? 120) / 7))}" customWidth="1"/>`).join('')
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><outlinePr summaryBelow="0"/></sheetPr>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRow - 1}" topLeftCell="A${freezeRow}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="18"/>
<cols>${colsXml}</cols>
<sheetData>${rowsXml.join('')}</sheetData>
${merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}
<autoFilter ref="A${freezeRow - 1}:${colName(cols.length - 1)}${Math.max(freezeRow - 1, r - 1)}"/>
</worksheet>`
  const fmtXml = [
    '<numFmt numFmtId="164" formatCode="dd/mm/yyyy"/>',
    '<numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/>',
    '<numFmt numFmtId="166" formatCode="#,##0 &quot;₫&quot;"/>',
    ...customFmts.map((f, i) => `<numFmt numFmtId="${167 + i}" formatCode="${esc(f)}"/>`),
  ]
  const border = 'borderId="1" applyBorder="1"'
  const xf = (fmt: number, font = 0, fill = 0, extra = '') =>
    `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" ${border} xfId="0"${fmt ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fill ? ' applyFill="1"' : ''}${extra}/>`
  const xfs = [
    xf(0), // 0
    `<xf numFmtId="0" fontId="1" fillId="2" ${border} xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>`, // 1 header
    xf(3), xf(4), xf(164), xf(165), xf(9), xf(166), // 2..7
    xf(0, 1, 3), xf(3, 1, 3), // 8,9 nhóm
    xf(0, 2, 0), // 10 tiêu đề
    ...customFmts.flatMap((_, i) => [xf(167 + i), xf(167 + i, 1, 3)]),
  ]
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="${fmtXml.length}">${fmtXml.join('')}</numFmts>
<fonts count="3"><font><sz val="11"/><name val="Segoe UI"/></font><font><b/><sz val="11"/><name val="Segoe UI"/></font><font><b/><sz val="14"/><color rgb="FF0F6CBD"/><name val="Segoe UI"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEBF3FC"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF5F5F5"/></patternFill></fill></fills>
<borders count="2"><border/><border><left style="thin"><color rgb="FFE0E0E0"/></left><right style="thin"><color rgb="FFE0E0E0"/></right><top style="thin"><color rgb="FFE0E0E0"/></top><bottom style="thin"><color rgb="FFE0E0E0"/></bottom></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`
  const sheetName = esc((o.sheetName ?? 'Sheet1').slice(0, 31).replace(/[\\/?*[\]:]/g, ' '))
  const blob = zipStore([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${sheetName}'!$A$${freezeRow - 1}:$${colName(cols.length - 1)}$${Math.max(freezeRow - 1, r - 1)}</definedName></definedNames></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'xl/styles.xml', data: styles },
    { name: 'xl/worksheets/sheet1.xml', data: sheet },
  ])
  downloadBlob(blob, o.filename.endsWith('.xlsx') ? o.filename : `${o.filename}.xlsx`)
  return blob
}

// ───────────────────────── XLSX reader
async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new Error('Trình duyệt không hỗ trợ giải nén (DecompressionStream)')
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function unzip(buf: ArrayBuffer): Promise<Map<string, string>> {
  const v = new DataView(buf)
  const u8 = new Uint8Array(buf)
  let eocd = -1
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new Error('Tệp không phải định dạng .xlsx hợp lệ')
  const count = v.getUint16(eocd + 10, true)
  let p = v.getUint32(eocd + 16, true)
  const out = new Map<string, string>()
  const dec = new TextDecoder()
  for (let n = 0; n < count; n++) {
    const method = v.getUint16(p + 10, true)
    const csize = v.getUint32(p + 20, true)
    const nlen = v.getUint16(p + 28, true)
    const elen = v.getUint16(p + 30, true)
    const clen = v.getUint16(p + 32, true)
    const lofs = v.getUint32(p + 42, true)
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen))
    p += 46 + nlen + elen + clen
    if (!/^(xl\/(sharedStrings|workbook|styles)\.xml|xl\/worksheets\/sheet\d+\.xml|xl\/_rels\/workbook\.xml\.rels)$/.test(name)) continue
    const lnl = v.getUint16(lofs + 26, true)
    const lel = v.getUint16(lofs + 28, true)
    const start = lofs + 30 + lnl + lel
    const raw = u8.subarray(start, start + csize)
    const data = method === 8 ? await inflateRaw(raw) : raw
    out.set(name, dec.decode(data))
  }
  return out
}

/** Đọc sheet đầu tiên (hoặc theo tên) → mảng 2 chiều giá trị (số, chuỗi, boolean, Date nếu ô định dạng ngày) */
export async function readXlsx(file: File | ArrayBuffer, sheet?: string): Promise<any[][]> {
  const buf = file instanceof ArrayBuffer ? file : await file.arrayBuffer()
  const files = await unzip(buf)
  const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
  const shared: string[] = []
  const ss = files.get('xl/sharedStrings.xml')
  if (ss) xml(ss).querySelectorAll('si').forEach((si) => shared.push(Array.from(si.getElementsByTagName('t')).map((t) => t.textContent ?? '').join('')))
  // style index → có phải định dạng ngày không
  const dateStyles = new Set<number>()
  const st = files.get('xl/styles.xml')
  if (st) {
    const doc = xml(st)
    const custom = new Map<number, string>()
    doc.querySelectorAll('numFmt').forEach((f) => custom.set(Number(f.getAttribute('numFmtId')), f.getAttribute('formatCode') ?? ''))
    const xfs = doc.querySelector('cellXfs')?.querySelectorAll('xf') ?? []
    Array.from(xfs).forEach((x, i) => {
      const id = Number(x.getAttribute('numFmtId') ?? 0)
      const code = custom.get(id) ?? ''
      if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[dmyh]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]/g, ''))) dateStyles.add(i)
    })
  }
  let sheetPath = 'xl/worksheets/sheet1.xml'
  if (sheet && files.get('xl/workbook.xml')) {
    const wb = xml(files.get('xl/workbook.xml')!)
    const el = Array.from(wb.querySelectorAll('sheet')).find((s) => s.getAttribute('name') === sheet)
    const rid = el?.getAttribute('r:id')
    const rels = files.get('xl/_rels/workbook.xml.rels')
    const target = rels && rid ? xml(rels).querySelector(`Relationship[Id="${rid}"]`)?.getAttribute('Target') : null
    if (target) sheetPath = `xl/${target.replace(/^\/?xl\//, '')}`
  }
  const sx = files.get(sheetPath) ?? [...files.entries()].find(([k]) => k.startsWith('xl/worksheets/'))?.[1]
  if (!sx) throw new Error('Không tìm thấy sheet dữ liệu')
  const doc = xml(sx)
  const grid: any[][] = []
  const colIdx = (ref: string) => {
    const letters = ref.match(/^[A-Z]+/)![0]
    let n = 0
    for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
    return n - 1
  }
  doc.querySelectorAll('sheetData > row').forEach((rowEl) => {
    const ri = Number(rowEl.getAttribute('r')) - 1
    const row: any[] = (grid[ri] = grid[ri] ?? [])
    rowEl.querySelectorAll('c').forEach((c) => {
      const ref = c.getAttribute('r')!
      const t = c.getAttribute('t')
      const s = Number(c.getAttribute('s') ?? 0)
      const v = c.querySelector('v')?.textContent
      let val: any = null
      if (t === 's') val = shared[Number(v)]
      else if (t === 'inlineStr') val = Array.from(c.getElementsByTagName('t')).map((x) => x.textContent ?? '').join('')
      else if (t === 'b') val = v === '1'
      else if (t === 'str' || t === 'e') val = v ?? ''
      else if (v !== undefined && v !== null) {
        const n = Number(v)
        val = dateStyles.has(s) ? excelSerialToDate(n) : n
      }
      row[colIdx(ref)] = val
    })
  })
  return Array.from(grid, (r) => Array.from(r ?? [], (x) => (x === undefined ? null : x)))
}

// ───────────────────────── CSV
export function toCsv(o: ExportOptions, formatted: (col: ExportColumn, v: any) => string, delimiter = ','): string {
  const q = (s: string) => (/[",\n\r;\t]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
  const lines = [o.columns.map((c) => q(c.title)).join(delimiter)]
  for (const r of o.rows) lines.push(o.columns.map((c, i) => q((i === 0 && r.level ? '  '.repeat(r.level) : '') + formatted(c, r.values[c.key]))).join(delimiter))
  return lines.join('\r\n')
}
export function exportCsv(o: ExportOptions, formatted: (col: ExportColumn, v: any) => string) {
  const csv = toCsv(o, formatted)
  downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), o.filename.endsWith('.csv') ? o.filename : `${o.filename}.csv`)
}
export async function readCsv(file: File): Promise<string[][]> {
  let text = await file.text()
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  return parseDelimited(text)
}

// ───────────────────────── Bảng HTML (in PDF + clipboard)
export function toHtmlTable(o: ExportOptions, formatted: (col: ExportColumn, v: any) => string, align: (c: ExportColumn) => string): string {
  const head = (o.headerRows?.length ? o.headerRows : [o.columns.map((c) => ({ title: c.title, colspan: 1, rowspan: 1 }))])
    .map((hr) => `<tr>${hr.map((h) => `<th colspan="${h.colspan}" rowspan="${h.rowspan}">${esc(h.title)}</th>`).join('')}</tr>`)
    .join('')
  const body = o.rows
    .map((r) => `<tr class="${r.kind ?? 'data'}">${o.columns.map((c, i) => `<td style="text-align:${align(c)};${i === 0 && r.level ? `padding-left:${8 + r.level * 16}px` : ''}">${esc(formatted(c, r.values[c.key]))}</td>`).join('')}</tr>`)
    .join('')
  return `<table><thead>${head}</thead><tbody>${body}</tbody></table>`
}

export function printPdf(o: ExportOptions, formatted: (col: ExportColumn, v: any) => string, align: (c: ExportColumn) => string) {
  const iframe = document.createElement('iframe')
  Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' })
  document.body.appendChild(iframe)
  const d = iframe.contentDocument!
  const now = new Date().toLocaleString(o.locale ?? 'vi-VN')
  d.open()
  d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.filename)}</title><style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font: 10pt 'Segoe UI', Roboto, Arial, sans-serif; color: #242424; }
    h1 { font-size: 15pt; color: #0f6cbd; margin: 0 0 2px; }
    .meta { color: #616161; font-size: 9pt; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; }
    thead { display: table-header-group; }
    th { background: #ebf3fc; font-weight: 600; text-align: center; }
    th, td { border: 1px solid #d1d1d1; padding: 4px 6px; }
    tr { page-break-inside: avoid; }
    tr.group td, tr.summary td { background: #f5f5f5; font-weight: 600; }
  </style></head><body>
  <h1>${esc(o.title ?? o.filename)}</h1><div class="meta">Xuất lúc ${esc(now)} · ${o.rows.filter((r) => (r.kind ?? 'data') === 'data').length} dòng</div>
  ${toHtmlTable(o, formatted, align)}</body></html>`)
  d.close()
  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => iframe.remove(), 1000)
  }, 250)
}

/** Ghi clipboard dạng TSV + HTML (dán vào Excel giữ cột / định dạng) */
export async function writeClipboard(tsv: string, html?: string) {
  try {
    if (html && typeof ClipboardItem !== 'undefined') {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([tsv], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })])
    } else await navigator.clipboard.writeText(tsv)
    return true
  } catch {
    // fallback execCommand
    const ta = document.createElement('textarea')
    ta.value = tsv
    Object.assign(ta.style, { position: 'fixed', opacity: '0' })
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
