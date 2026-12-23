// Ngân sách kích thước: dựng từng “điểm dùng” từ dist-lib (React là external) và so gzip với budget.
//   npm run build:lib && node scripts/size-budget.mjs            (thoát mã 1 nếu vượt)
//   node scripts/size-budget.mjs --update                          (ghi lại số đo hiện tại + 10% làm budget)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const LIB = resolve('dist-lib/bong-ui/index.js')
if (!existsSync(LIB)) {
  console.error('Chưa có dist-lib — chạy npm run build:lib trước')
  process.exit(1)
}
const BUDGET_FILE = 'scripts/size-budget.json'
const CASES = {
  'Button (lõi + tailwind-merge)': ['BongButton'],
  'Form (BongForm + rules)': ['BongForm'],
  'DataGrid': ['BongDataGrid'],
  'Biểu đồ (4 loại)': ['BongBarChart', 'BongLineChart', 'BongDonutChart', 'BongHeatmap'],
  'Nghiệp vụ (ma trận, pivot, gantt, kanban)': ['BongRiskMatrix', 'BongPivotTable', 'BongGantt', 'BongKanban'],
  'Đa phương tiện (ảnh, cắt ảnh, video, bản đồ)': ['BongImage', 'BongImageGallery', 'BongImageCropper', 'BongVideo', 'BongMap', 'compressImage'],
  'Toàn bộ thư viện': ['*'],
}

async function measure(names) {
  const code = names[0] === '*' ? `import * as all from '${LIB}'; console.log(all)` : `import { ${names.join(', ')} } from '${LIB}'; console.log(${names.join(', ')})`
  mkdirSync('node_modules/.size-budget', { recursive: true })
  const entry = resolve('node_modules/.size-budget/entry.js')
  writeFileSync(entry, code)
  const out = await build({
    logLevel: 'silent',
    configFile: false,
    build: { write: false, minify: true, lib: { entry, formats: ['es'], fileName: 'x' }, rollupOptions: { external: [/^react($|\/)/, /^react-dom($|\/)/] } },
  })
  const chunks = (Array.isArray(out) ? out : [out]).flatMap((o) => o.output).filter((c) => c.type === 'chunk')
  const bytes = chunks.reduce((s, c) => s + Buffer.byteLength(c.code), 0)
  const gz = chunks.reduce((s, c) => s + gzipSync(c.code, { level: 9 }).length, 0)
  return { bytes, gz }
}

const budget = existsSync(BUDGET_FILE) ? JSON.parse(readFileSync(BUDGET_FILE, 'utf8')) : {}
const update = process.argv.includes('--update')
const rows = []
let fail = false
for (const [name, imports] of Object.entries(CASES)) {
  const m = await measure(imports)
  const b = budget[name]
  const over = b !== undefined && m.gz > b
  fail ||= over
  rows.push({ 'Điểm dùng': name, 'min (KB)': (m.bytes / 1024).toFixed(1), 'gzip (KB)': (m.gz / 1024).toFixed(1), 'budget gzip (KB)': b ? (b / 1024).toFixed(1) : '—', '': over ? '✗ VƯỢT' : '✓' })
  if (update) budget[name] = Math.ceil(m.gz * 1.1)
}
for (const css of ['bong-ui.css', 'bong-ui-core.css']) {
  const s = readFileSync(`dist-lib/${css}`)
  const gz = gzipSync(s, { level: 9 }).length
  const b = budget[css]
  const over = b !== undefined && gz > b
  fail ||= over
  rows.push({ 'Điểm dùng': css, 'min (KB)': (s.length / 1024).toFixed(1), 'gzip (KB)': (gz / 1024).toFixed(1), 'budget gzip (KB)': b ? (b / 1024).toFixed(1) : '—', '': over ? '✗ VƯỢT' : '✓' })
  if (update) budget[css] = Math.ceil(gz * 1.1)
}
console.table(rows)
if (update) {
  writeFileSync(BUDGET_FILE, JSON.stringify(budget, null, 2) + '\n')
  console.log('Đã ghi budget mới vào', BUDGET_FILE)
} else if (fail) {
  console.error('Vượt ngân sách kích thước')
  process.exit(1)
}
