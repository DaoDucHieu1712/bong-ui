import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BongAvatar, BongBadge, BongButton, BongDataGrid, BongRadioGroup, BongSwitch, registerCell, testGroup, toast,
  type DataGridHandle, type DataSource, type GridColumn, type GridSchema, type RowKey,
} from '../bong-ui'
import { DocExample } from './DocExample'
import { CATEGORY, LEVEL_MAP, ORG_OPTIONS, PEOPLE, PEOPLE_OPTIONS, STATUS_MAP, makeActions, makeRisks, rng, type ActionItem, type Risk } from './gridData'

// ───────── ô tuỳ biến dùng chung (registerCell) ─────────
registerCell('risk-owner', ({ row, value }: { row: Risk; value: string }) => (
  <div className="flex min-w-0 items-center gap-2">
    <BongAvatar name={value} size={24} presence={row.status === 'closed' ? 'offline' : 'available'} />
    <div className="flex min-w-0 flex-col leading-4">
      <span className="truncate font-semibold">{value}</span>
      <span className="text-200 text-fg-3">{row.block}</span>
    </div>
  </div>
))

const actionsCache = new Map<string, ActionItem[]>()
const actionsOf = (id: string) => {
  if (!actionsCache.has(id)) actionsCache.set(id, makeActions(id, id.charCodeAt(5) * 7))
  return actionsCache.get(id)!
}
const TODAY = new Date(2026, 11, 11)

// ═══════════════ 1. Lưới báo cáo đầy đủ
const FULL_CODE = `const schema: GridSchema<Risk> = {
  title: 'Sổ đăng ký rủi ro',
  toolbar: { computed: true },          // tìm kiếm, bộ lọc, nhóm, cột, mật độ, nhập/xuất, hoàn tác, sửa hàng loạt
  rowNumbers: true,                     // cột # + trạng thái dòng
  selection: 'multiple',
  editable: true,
  summary: true,
  pagination: { pageSize: 20 },
  stateKey: 'risk-register',            // nhớ thứ tự / độ rộng / ghim / sort
  rowValidate: (r) => r.due < r.detected ? { due: 'Hạn phải sau ngày phát hiện' } : null,
  conditionalFormats: [
    { type: 'dataBar', column: 'loss' },
    { type: 'iconSet', column: 'delta', thresholds: [0, 1] },
    { type: 'rule', columns: ['due'], when: (_, r) => r.due < today, style: { color: 'var(--bong-danger)' } },
  ],
  contextMenu: ({ row }) => [{ key: 'escalate', label: 'Báo cáo HĐQT' }],
  detail: { height: 210 },
  columns: [
    { key: 'id', title: 'Mã', fixed: 'left', cell: 'link' },
    { key: 'title', editable: true, required: true, rules: [{ type: 'minLength', value: 6 }] },
    { key: 'unit', editable: true, editor: 'select', editorOptions: { options: ORG_TREE, leafOnly: true } },
    { key: 'assess', title: 'Đánh giá', children: [ … ] },   // header 2 tầng
    { key: 'score', cell: 'heat', expression: 'likelihood * impact', aggregate: 'avg' },
    { key: 'actions', fixed: 'right', cell: 'actions', cellOptions: { inline: […], items: […] } },
  ],
}

const grid = useRef<DataGridHandle<Risk>>(null)
<BongDataGrid ref={grid} schema={schema} rows={rows} onRowsChange={setRows}
  selected={ids} onSelectedChange={setIds} maxHeight={560}
  toolbarStart={<BongButton onClick={() => grid.current?.addRow(blank)}>Thêm</BongButton>}
  renderDetail={(row) => <RiskDetail row={row} />} />`

function FullGrid() {
  const [rows, setRows] = useState<Risk[]>(() => makeRisks(64))
  const [sel, setSel] = useState<RowKey[]>([])
  const grid = useRef<DataGridHandle<Risk>>(null)
  const seq = useRef(900)
  const schema = useMemo<GridSchema<Risk>>(
    () => ({
      title: 'Sổ đăng ký rủi ro',
      rowKey: 'id',
      toolbar: { computed: true },
      rowNumbers: true,
      selection: 'multiple',
      editable: true,
      summary: { label: 'Tổng cộng' },
      pagination: { pageSize: 20, pageSizes: [10, 20, 50] },
      stateKey: 'docs-full-grid',
      exportFilename: 'so-dang-ky-rui-ro',
      rowValidate: (r) => (r.due && r.detected && r.due < r.detected ? { due: 'Hạn xử lý phải sau ngày phát hiện' } : null),
      conditionalFormats: [
        { type: 'dataBar', column: 'loss', color: 'rgba(15,108,189,.16)' },
        { type: 'iconSet', column: 'delta', thresholds: [0, 1], icons: ['arrow-down', 'subtract', 'arrow-up'], colors: ['var(--bong-success)', 'var(--bong-fg-3)', 'var(--bong-danger)'] },
        { type: 'rule', columns: ['due'], when: (_, r) => r.status !== 'closed' && r.due < TODAY, style: { color: 'var(--bong-danger)', fontWeight: '600' } },
      ],
      contextMenu: ({ row }) => (row ? [{ key: 'escalate', label: `Báo cáo HĐQT: ${row.id}`, icon: 'send' }] : []),
      detail: { height: 210 },
      columns: [
        { key: 'id', title: 'Mã', width: 100, fixed: 'left', cell: 'link', sortable: true, description: 'Mã rủi ro (tự sinh)' },
        { key: 'title', title: 'Tên rủi ro', width: 250, ellipsis: true, sortable: true, editable: true, required: true, rules: [{ type: 'minLength', value: 6 }] },
        { key: 'unit', title: 'Đơn vị', width: 170, editable: true, editor: 'select', editorOptions: { options: ORG_OPTIONS, leafOnly: true } },
        { key: 'owner', title: 'Phụ trách', width: 170, cell: 'user', editable: true, editor: 'combobox', editorOptions: { options: PEOPLE_OPTIONS }, cellOptions: { avatarSize: 20 } },
        { key: 'level', title: 'Mức độ', width: 124, cell: 'badge', cellOptions: { map: LEVEL_MAP }, editable: true, sortable: true, sortValue: (r) => ['low', 'medium', 'high', 'critical'].indexOf(r.level) },
        {
          key: 'assess', title: 'Đánh giá', children: [
            { key: 'likelihood', title: 'Khả năng', width: 90, cell: 'number', editable: true, rules: [{ type: 'min', value: 1 }, { type: 'max', value: 5 }], aggregate: 'avg' },
            { key: 'impact', title: 'Ảnh hưởng', width: 96, cell: 'number', editable: true, rules: [{ type: 'min', value: 1 }, { type: 'max', value: 5 }], aggregate: 'avg' },
            { key: 'score', title: 'Điểm', width: 76, cell: 'heat', expression: 'likelihood * impact', aggregate: 'avg', sortable: true },
          ],
        },
        { key: 'loss', title: 'Tổn thất ước tính', width: 150, cell: 'currency', cellOptions: { compact: true }, editable: true, aggregate: 'sum', sortable: true, rules: [{ type: 'min', value: 0, message: 'Không được âm' }] },
        { key: 'progress', title: 'Tiến độ', width: 140, cell: 'progress', aggregate: 'avg', sortable: true },
        { key: 'delta', title: 'Δ tháng', width: 92, cell: 'trend', cellOptions: { invert: true } },
        { key: 'detected', title: 'Phát hiện', width: 112, cell: 'date', editable: true, sortable: true },
        { key: 'due', title: 'Hạn xử lý', width: 112, cell: 'date', editable: true, sortable: true },
        { key: 'reviewTime', title: 'Giờ họp', width: 84, cell: 'time', editable: true },
        { key: 'kri', title: 'KRI', width: 64, cell: 'checkbox', editable: true },
        { key: 'monitored', title: 'Theo dõi', width: 84, cell: 'switch', editable: (r) => !r.approved },
        { key: 'status', title: 'Trạng thái', width: 120, cell: 'status', cellOptions: { map: STATUS_MAP }, editable: true },
        { key: 'tags', title: 'Phân loại', width: 170, cell: 'tags', cellOptions: { max: 2 }, hidden: true },
        {
          key: 'actions', title: '', width: 84, fixed: 'right', cell: 'actions', resizable: false,
          cellOptions: { inline: [{ key: 'detail', icon: 'eye', label: 'Xem chi tiết' }], items: [{ key: 'assign', label: 'Giao cho…', icon: 'person' }, { key: 'd', divider: true }, { key: 'delete', label: 'Xoá', icon: 'delete', danger: true }] },
        },
      ],
    }),
    [],
  )
  const addRisk = () =>
    grid.current?.addRow(
      { id: `RR-N${++seq.current}`, title: '', unit: null, block: '', owner: '', category: '', level: 'medium', likelihood: 3, impact: 3, loss: 0, progress: 0, delta: 0, trend: [], tags: [], status: 'open', detected: new Date(2026, 11, 11), due: new Date(2027, 0, 11), reviewTime: '09:00', kri: false, approved: false, monitored: true, note: '' } as unknown as Risk,
      'top',
    )
  const save = () => {
    const errs = grid.current?.validateAll() ?? []
    if (errs.length) return toast.error('Chưa thể lưu', `${errs.length} ô không hợp lệ — đã chuyển tới ô lỗi đầu tiên.`)
    const ch = grid.current?.getChanges() ?? []
    grid.current?.resetChanges()
    toast.success('Đã lưu', `${ch.length} ô thay đổi được gửi lên server.`)
  }
  const detailSchema = useMemo<GridSchema<ActionItem>>(
    () => ({ rowKey: 'id', density: 'compact', columns: [{ key: 'action', title: 'Hành động', width: 220 }, { key: 'owner', title: 'Người làm', width: 160, cell: 'user', cellOptions: { avatarSize: 20 } }, { key: 'due', title: 'Hạn', width: 110, cell: 'date' }, { key: 'cost', title: 'Chi phí', width: 130, cell: 'currency' }, { key: 'done', title: 'Xong', width: 70, cell: 'boolean' }] }),
    [],
  )
  const barcodeSchema = useMemo<GridSchema<Risk>>(() => ({ rowKey: 'id', bordered: false, columns: [{ key: 'id', title: '', width: 180, cell: 'barcode' }] }), [])
  return (
    <BongDataGrid
      ref={grid}
      schema={schema}
      rows={rows}
      onRowsChange={setRows}
      selected={sel}
      onSelectedChange={setSel}
      maxHeight={560}
      onAction={(key, row) => (key === 'delete' ? grid.current?.removeRows([row.id]) : toast.info(row.id, `Thao tác: ${key}`))}
      onContextAction={(k, c) => k === 'escalate' && toast.info('Đã gửi HĐQT', c.row?.id)}
      toolbarStart={
        <>
          <BongButton size="small" appearance="primary" icon="add" onClick={addRisk}>Thêm</BongButton>
          <BongButton size="small" icon="save" onClick={save}>Lưu</BongButton>
        </>
      }
      renderDetail={(row) => (
        <div className="grid grid-cols-3 gap-4 text-300">
          <div><div className="text-200 text-fg-3">Đơn vị / Khối</div><div className="font-semibold">{row.block}</div></div>
          <div><div className="text-200 text-fg-3">Loại rủi ro</div><div className="font-semibold">{row.category}</div></div>
          <div><div className="text-200 text-fg-3">Mã vạch hồ sơ</div><div className="mt-1"><BongDataGrid schema={barcodeSchema} rows={[row]} /></div></div>
          <div className="col-span-3">
            <div className="mb-1 text-200 text-fg-3">Hành động khắc phục</div>
            <BongDataGrid schema={detailSchema} rows={actionsOf(row.id)} />
          </div>
        </div>
      )}
    />
  )
}

// ═══════════════ 2. Nhóm động
function GroupGrid() {
  const [rows] = useState(() => makeRisks(64))
  const schema = useMemo<GridSchema<Risk>>(
    () => ({
      rowKey: 'id',
      groupBy: ['block', 'level'],
      groupPanel: true,
      groupFooter: true,
      defaultExpandDepth: 1,
      summary: true,
      toolbar: { search: true, filter: false, columns: true, density: false, export: ['xlsx', 'pdf'] },
      selection: 'multiple',
      density: 'compact',
      groupLabel: (f, v) => (f === 'level' ? `Mức độ: ${LEVEL_MAP[v as keyof typeof LEVEL_MAP]?.label ?? v}` : String(v)),
      columns: [
        { key: 'id', title: 'Mã', width: 260, cell: 'link' },
        { key: 'title', title: 'Rủi ro', width: 240, ellipsis: true },
        { key: 'block', title: 'Khối', width: 140 },
        { key: 'category', title: 'Loại', width: 120 },
        { key: 'level', title: 'Mức độ', width: 120, cell: 'badge', cellOptions: { map: LEVEL_MAP } },
        { key: 'owner', title: 'Phụ trách', width: 160, cell: 'user', cellOptions: { avatarSize: 20 } },
        { key: 'cnt', title: 'Số RR', width: 80, cell: 'number', value: () => 1, aggregate: 'count' },
        { key: 'score', title: 'Điểm TB', width: 90, cell: 'heat', expression: 'likelihood * impact', aggregate: 'avg' },
        { key: 'loss', title: 'Tổn thất', width: 140, cell: 'currency', cellOptions: { compact: true }, aggregate: 'sum' },
        { key: 'rate', title: 'Tỷ lệ đóng', width: 110, cell: 'percent', value: (r) => (r.status === 'closed' ? 1 : 0), aggregateExpression: 'AVG(rate)', format: () => '' },
      ],
    }),
    [],
  )
  return <BongDataGrid schema={schema} rows={rows} maxHeight={460} />
}

// ═══════════════ 3. TreeGrid + lazy load
interface OrgNode { id: string; name: string; type: 'block' | 'unit' | 'team'; head?: string; budget?: number; spent?: number; staff?: number; lazy?: boolean; children?: OrgNode[] }
function TreeGrid() {
  const [rows, setRows] = useState<OrgNode[]>([
    { id: 'b1', name: 'Khối Kinh doanh', type: 'block', children: [
      { id: 'u1', name: 'Khối Tín dụng', type: 'unit', head: 'Nguyễn Văn An', lazy: true },
      { id: 'u2', name: 'Khối Ngân hàng bán lẻ', type: 'unit', head: 'Trần Thị Bình', lazy: true },
    ] },
    { id: 'b2', name: 'Khối Hỗ trợ', type: 'block', children: [
      { id: 'u3', name: 'Khối Vận hành', type: 'unit', head: 'Lê Hoàng Cường', lazy: true },
      { id: 'u4', name: 'Khối Công nghệ', type: 'unit', head: 'Phạm Minh Đức', lazy: true },
    ] },
  ])
  const [log, setLog] = useState<string[]>([])
  const grid = useRef<DataGridHandle<OrgNode>>(null)
  const schema = useMemo<GridSchema<OrgNode>>(
    () => ({
      rowKey: 'id',
      mode: 'tree',
      defaultExpandDepth: 1,
      summary: true,
      selection: 'multiple',
      toolbar: { search: true, filter: false, group: false, density: false, export: ['xlsx'] },
      hasChildren: (r) => !!r.lazy,
      loadChildren: async (r) => {
        setLog((l) => [...l, `GET /units/${r.id}/teams`])
        await new Promise((res) => setTimeout(res, 700))
        const g = rng(r.id.charCodeAt(1))
        return ['Tổ Kiểm soát', 'Tổ Nghiệp vụ', 'Tổ Hỗ trợ'].map((n, i) => ({ id: `${r.id}-t${i}`, name: `${n} ${r.name.replace('Khối ', '')}`, type: 'team' as const, head: PEOPLE[Math.floor(g() * PEOPLE.length)], budget: Math.round(g() * 40 + 10) * 100_000_000, spent: Math.round(g() * 35 + 5) * 100_000_000, staff: 5 + Math.floor(g() * 30) }))
      },
      columns: [
        { key: 'name', title: 'Đơn vị', width: 320, sortable: true },
        { key: 'type', title: 'Cấp', width: 90, cell: 'tag', cellOptions: { map: { block: { label: 'Khối' }, unit: { label: 'Đơn vị' }, team: { label: 'Tổ' } } } },
        { key: 'head', title: 'Trưởng', width: 180, cell: 'user', cellOptions: { avatarSize: 20 } },
        { key: 'staff', title: 'Nhân sự', width: 90, cell: 'number', aggregate: 'sum' },
        { key: 'budget', title: 'Ngân sách', width: 140, cell: 'currency', cellOptions: { compact: true }, aggregate: 'sum' },
        { key: 'spent', title: 'Đã chi', width: 140, cell: 'currency', cellOptions: { compact: true }, aggregate: 'sum' },
        { key: 'used', title: 'Tỷ lệ', width: 150, cell: 'progress', aggregateExpression: 'SUM(spent) / SUM(budget)', expression: 'spent / budget' },
      ],
    }),
    [],
  )
  return (
    <>
      <div className="flex items-center gap-2 border-b border-stroke-2 bg-surface-2 px-3 py-1.5 text-200">
        <BongButton size="small" appearance="subtle" icon="chevron-down" onClick={() => grid.current?.expandAll()}>Mở tất cả</BongButton>
        <BongButton size="small" appearance="subtle" icon="chevron-right" onClick={() => grid.current?.collapseAll()}>Thu gọn</BongButton>
        <span className="ms-auto font-mono text-fg-3">{log[log.length - 1] ?? 'Chưa tải nhánh nào'}</span>
      </div>
      <BongDataGrid ref={grid} schema={schema} rows={rows} onRowsChange={setRows} />
    </>
  )
}

// ═══════════════ 4. Master–detail
function MasterDetail() {
  const [rows, setRows] = useState(() => makeRisks(12, 3))
  const [, force] = useState(0)
  const master = useMemo<GridSchema<Risk>>(
    () => ({
      rowKey: 'id',
      detail: { height: 220 },
      columns: [
        { key: 'id', title: 'Mã', width: 100, cell: 'link' },
        { key: 'title', title: 'Rủi ro', width: 280, ellipsis: true },
        { key: 'owner', title: 'Phụ trách', width: 180, cell: 'user' },
        { key: 'level', title: 'Mức độ', width: 120, cell: 'badge', cellOptions: { map: LEVEL_MAP } },
        { key: 'nAct', title: 'Hành động', width: 100, cell: 'number', value: (r) => actionsOf(r.id).length },
        { key: 'cost', title: 'Chi phí khắc phục', width: 160, cell: 'currency', cellOptions: { compact: true }, value: (r) => actionsOf(r.id).reduce((s, a) => s + a.cost, 0) },
      ],
    }),
    [],
  )
  const detail = useMemo<GridSchema<ActionItem>>(
    () => ({
      rowKey: 'id',
      density: 'compact',
      editable: true,
      summary: true,
      columns: [
        { key: 'action', title: 'Hành động khắc phục', width: 220, editable: true, required: true },
        { key: 'owner', title: 'Người thực hiện', width: 170, cell: 'user', cellOptions: { avatarSize: 20 } },
        { key: 'due', title: 'Hạn', width: 110, cell: 'date', editable: true },
        { key: 'cost', title: 'Chi phí', width: 130, cell: 'currency', aggregate: 'sum', editable: true },
        { key: 'done', title: 'Xong', width: 70, cell: 'checkbox', editable: true, aggregate: (rs) => `${rs.filter((r) => r.done).length}/${rs.length}` },
      ],
    }),
    [],
  )
  return (
    <BongDataGrid
      schema={master}
      rows={rows}
      onRowsChange={setRows}
      renderDetail={(row) => <BongDataGrid schema={detail} rows={actionsOf(row.id)} onRowsChange={(v) => (actionsCache.set(row.id, v), force((n) => n + 1))} />}
    />
  )
}

// ═══════════════ 5. 100.000 dòng × 31 cột
const MONTHS = Array.from({ length: 24 }, (_, i) => `T${(i % 12) + 1}/${2025 + Math.floor(i / 12)}`)
function BigGrid() {
  const [rows, setRows] = useState<Record<string, any>[]>([])
  const [ms, setMs] = useState(0)
  const gen = () => {
    const t0 = performance.now()
    const r = rng(99)
    const out: Record<string, any>[] = new Array(100_000)
    for (let i = 0; i < 100_000; i++) {
      const row: Record<string, any> = { id: i + 1, code: `GD${String(i + 1).padStart(7, '0')}`, branch: `CN ${1 + Math.floor(r() * 64)}`, product: CATEGORY[Math.floor(r() * CATEGORY.length)], amount: Math.round(r() * 5e9), risk: 1 + Math.floor(r() * 25), date: new Date(2026, Math.floor(r() * 12), 1 + Math.floor(r() * 27)), flag: r() < 0.1 }
      for (let m = 0; m < MONTHS.length; m++) row[`m${m}`] = Math.round(r() * 1000)
      out[i] = row
    }
    setRows(out)
    setMs(Math.round(performance.now() - t0))
  }
  const schema = useMemo<GridSchema>(
    () => ({
      rowKey: 'id',
      virtual: true,
      virtualColumns: true,
      rowNumbers: true,
      density: 'compact',
      summary: true,
      toolbar: { search: true, filter: true, group: false, columns: true, density: true, export: ['csv'] },
      columns: [
        { key: 'code', title: 'Mã GD', width: 110, fixed: 'left', sortable: true },
        { key: 'branch', title: 'Chi nhánh', width: 100, sortable: true },
        { key: 'product', title: 'Sản phẩm', width: 110, sortable: true },
        { key: 'amount', title: 'Số tiền', width: 150, cell: 'currency', sortable: true, aggregate: 'sum' },
        { key: 'risk', title: 'Điểm RR', width: 84, cell: 'heat', sortable: true, aggregate: 'avg' },
        { key: 'date', title: 'Ngày', width: 104, cell: 'date', sortable: true },
        { key: 'flag', title: 'Cảnh báo', width: 84, cell: 'boolean' },
        ...MONTHS.map((m, i): GridColumn => ({ key: `m${i}`, title: m, width: 84, cell: 'number', aggregate: 'sum' })),
      ],
    }),
    [],
  )
  return (
    <>
      <div className="flex items-center gap-3 border-b border-stroke-2 bg-surface-2 px-3 py-1.5 text-200">
        <BongButton size="small" appearance={rows.length ? 'secondary' : 'primary'} icon="data-bar" onClick={gen}>{rows.length ? 'Sinh lại' : 'Sinh 100.000 dòng'}</BongButton>
        {ms > 0 && <span className="text-fg-3">Sinh dữ liệu: {ms} ms</span>}
      </div>
      <BongDataGrid schema={schema} rows={rows} height={480} />
    </>
  )
}

// ═══════════════ 6. Server-side
const SERVER_DB = makeRisks(5000, 21)
const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd')
type Req = { id: number; text: string; status: 'ok' | 'aborted' | 'pending'; ms?: number }
function ServerGrid() {
  const [infinite, setInfinite] = useState(false)
  const [log, setLog] = useState<Req[]>([])
  const seq = useRef(0)
  const api = useMemo<DataSource<Risk>>(
    () => async (p) => {
      const id = ++seq.current
      const t0 = performance.now()
      const text = `GET /risks?page=${p.page}&size=${p.pageSize}${p.sort.length ? `&sort=${p.sort.map((s) => `${s.key}:${s.order}`).join(',')}` : ''}${p.search ? `&q=${encodeURIComponent(p.search)}` : ''}${p.filter ? '&filter=…' : ''}`
      const set = (patch: Partial<Req>) => setLog((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)))
      setLog((l) => [{ id, text, status: 'pending' as const }, ...l].slice(0, 6))
      await new Promise((res, rej) => {
        const timer = setTimeout(res, 350 + Math.random() * 350)
        p.signal.addEventListener('abort', () => {
          clearTimeout(timer)
          set({ status: 'aborted' })
          rej(new DOMException('Aborted', 'AbortError'))
        })
      })
      // “server” xử lý lọc / tìm / sort / trang
      const acc = {
        raw: (r: any, f: string) => (f === 'score' ? r.likelihood * r.impact : r[f]),
        text: (r: any, f: string) => String(f === 'level' ? LEVEL_MAP[r.level as keyof typeof LEVEL_MAP].label : (r[f] ?? '')),
        kind: (f: string) => (['loss', 'score', 'progress'].includes(f) ? 'number' : f === 'due' ? 'date' : ['level', 'status', 'owner'].includes(f) ? 'set' : 'text') as any,
      }
      let rows = SERVER_DB.filter((r) => (!p.search || strip(`${r.id} ${r.title} ${r.owner}`).includes(strip(p.search))) && (!p.filter || testGroup(p.filter, r, acc)))
      for (const s of [...p.sort].reverse()) rows = [...rows].sort((a, b) => (acc.raw(a, s.key) > acc.raw(b, s.key) ? 1 : -1) * (s.order === 'asc' ? 1 : -1))
      set({ status: 'ok', ms: Math.round(performance.now() - t0) })
      return { rows: rows.slice(p.offset, p.offset + p.pageSize), total: rows.length }
    },
    [],
  )
  const schema = useMemo<GridSchema<Risk>>(
    () => ({
      rowKey: 'id',
      pagination: { pageSize: infinite ? 50 : 25, mode: infinite ? 'infinite' : 'pages', pageSizes: [25, 50, 100] },
      toolbar: { search: true, filter: true, group: false, columns: false, density: false, export: false },
      density: 'compact',
      columns: [
        { key: 'id', title: 'Mã', width: 100, sortable: true },
        { key: 'title', title: 'Rủi ro', width: 260, ellipsis: true, sortable: true },
        { key: 'owner', title: 'Phụ trách', width: 160, sortable: true, cell: 'user', cellOptions: { avatarSize: 20 } },
        { key: 'level', title: 'Mức độ', width: 120, cell: 'badge', cellOptions: { map: LEVEL_MAP }, sortable: true },
        { key: 'score', title: 'Điểm', width: 80, cell: 'heat', value: (r) => r.likelihood * r.impact, sortable: true },
        { key: 'loss', title: 'Tổn thất', width: 140, cell: 'currency', cellOptions: { compact: true }, sortable: true },
        { key: 'due', title: 'Hạn', width: 110, cell: 'date', sortable: true },
      ],
    }),
    [infinite],
  )
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b border-stroke-2 bg-surface-2 px-3 py-1.5 text-200">
        <BongSwitch checked={infinite} onChange={setInfinite} label="Cuộn vô hạn (infinite scroll)" />
        <div className="ms-auto flex flex-col items-end font-mono text-[11px] leading-4">
          {log.slice(0, 3).map((r) => (
            <span key={r.id} className={r.status === 'aborted' ? 'text-danger line-through' : r.status === 'pending' ? 'text-brand-fg' : 'text-fg-3'}>
              #{r.id} {r.text} — {r.status === 'ok' ? `${r.ms} ms` : r.status}
            </span>
          ))}
        </div>
      </div>
      <BongDataGrid key={String(infinite)} schema={schema} dataSource={api} height={420} />
    </>
  )
}

// ═══════════════ 7. Realtime
interface Tick { id: string; name: string; price: number; change: number; volume: number; history: number[]; status: 'up' | 'down' | 'flat' }
const SYMBOLS = ['VCB', 'BID', 'CTG', 'TCB', 'MBB', 'ACB', 'VPB', 'HDB', 'STB', 'TPB', 'SHB', 'LPB']
function LiveGrid() {
  const [ticks, setTicks] = useState<Tick[]>(() => SYMBOLS.map((s, i) => ({ id: s, name: `Ngân hàng ${s}`, price: 18000 + i * 3700, change: 0, volume: 0, history: [18000 + i * 3700], status: 'flat' })))
  const [live, setLive] = useState(false)
  const grid = useRef<DataGridHandle<Tick>>(null)
  const ticksRef = useRef(ticks)
  ticksRef.current = ticks
  useEffect(() => {
    if (!live) return
    const tm = setInterval(() => {
      const picks = ticksRef.current.filter(() => Math.random() < 0.35)
      grid.current?.applyTransaction({
        update: picks.map((t) => {
          const d = Math.round(((Math.random() - 0.48) * 600) / 50) * 50
          const price = Math.max(1000, t.price + d)
          return { id: t.id, price, change: price - t.history[0], volume: t.volume + Math.round(Math.random() * 50000), history: [...t.history.slice(-14), price], status: d > 0 ? 'up' : d < 0 ? 'down' : 'flat' }
        }),
      })
    }, 900)
    return () => clearInterval(tm)
  }, [live])
  const schema = useMemo<GridSchema<Tick>>(
    () => ({
      rowKey: 'id',
      flashChanges: true,
      density: 'compact',
      summary: true,
      conditionalFormats: [
        { type: 'rule', columns: ['change', 'price'], when: (_, r) => r.change > 0, style: { color: 'var(--bong-success)' } },
        { type: 'rule', columns: ['change', 'price'], when: (_, r) => r.change < 0, style: { color: 'var(--bong-danger)' } },
      ],
      columns: [
        { key: 'id', title: 'Mã CK', width: 90, cellClass: () => 'font-semibold' },
        { key: 'name', title: 'Tên', width: 180 },
        { key: 'price', title: 'Giá', width: 110, cell: 'number', sortable: true },
        { key: 'change', title: '+/-', width: 100, cell: 'number', format: (v) => (v > 0 ? `+${v.toLocaleString('vi-VN')}` : v.toLocaleString('vi-VN')), sortable: true },
        { key: 'volume', title: 'Khối lượng', width: 130, cell: 'number', aggregate: 'sum', sortable: true },
        { key: 'history', title: 'Diễn biến', width: 110, cell: 'sparkline' },
      ],
    }),
    [],
  )
  return (
    <>
      <div className="flex items-center gap-2 border-b border-stroke-2 bg-surface-2 px-3 py-1.5">
        <BongButton size="small" appearance={live ? 'danger' : 'primary'} icon={live ? 'dismiss' : 'refresh'} onClick={() => setLive((v) => !v)}>{live ? 'Dừng' : 'Bắt đầu cập nhật'}</BongButton>
      </div>
      <BongDataGrid ref={grid} schema={schema} rows={ticks} onRowsChange={setTicks} />
    </>
  )
}

// ═══════════════ 8. Sửa theo dòng + hàng loạt + kiểm tra
function RowEditGrid() {
  const [rows, setRows] = useState(() => makeRisks(10, 5))
  const [sel, setSel] = useState<RowKey[]>([])
  const schema = useMemo<GridSchema<Risk>>(
    () => ({
      rowKey: 'id',
      editable: true,
      editMode: 'row',
      selection: 'multiple',
      rowNumbers: true,
      toolbar: { search: false, filter: false, group: false, columns: false, density: false, export: false, undo: true, bulkEdit: true },
      rowValidate: (r) => (r.status === 'closed' && r.progress < 1 ? 'Chỉ đóng rủi ro khi tiến độ đạt 100%' : r.due < r.detected ? { due: 'Hạn phải sau ngày phát hiện' } : null),
      columns: [
        { key: 'id', title: 'Mã', width: 96 },
        { key: 'title', title: 'Tên rủi ro', width: 230, editable: true, required: true, rules: [{ type: 'minLength', value: 6 }, { type: 'maxLength', value: 80 }] },
        { key: 'owner', title: 'Phụ trách', width: 170, editable: true, editor: 'combobox', editorOptions: { options: PEOPLE_OPTIONS }, cell: 'user', cellOptions: { avatarSize: 20 } },
        { key: 'likelihood', title: 'Khả năng', width: 90, cell: 'number', editable: true, rules: [{ type: 'min', value: 1 }, { type: 'max', value: 5 }] },
        { key: 'impact', title: 'Ảnh hưởng', width: 96, cell: 'number', editable: true, rules: [{ type: 'min', value: 1 }, { type: 'max', value: 5 }] },
        { key: 'progress', title: 'Tiến độ', width: 100, cell: 'percent', editable: true, rules: [{ type: 'min', value: 0 }, { type: 'max', value: 1, message: 'Tối đa 100%' }] },
        { key: 'detected', title: 'Phát hiện', width: 112, cell: 'date', editable: true },
        { key: 'due', title: 'Hạn xử lý', width: 112, cell: 'date', editable: true },
        { key: 'status', title: 'Trạng thái', width: 120, cell: 'status', cellOptions: { map: STATUS_MAP }, editable: true },
        { key: 'code', title: 'Mã nội bộ', width: 120, editable: true, rules: [{ type: 'pattern', value: /^[A-Z]{2}-\d{3}$/, message: 'Dạng AB-123' }] },
      ],
    }),
    [],
  )
  return <BongDataGrid schema={schema} rows={rows} onRowsChange={setRows} selected={sel} onSelectedChange={setSel} />
}

// ═══════════════ 9. Renderer + gộp ô
const THUMB_COLORS = ['#0f6cbd', '#107c10', '#c50f1f', '#8764b8', '#da3b01', '#038387']
const thumb = (seed: string) => {
  const c = THUMB_COLORS[[...seed].reduce((a, ch) => a + ch.charCodeAt(0), 0) % THUMB_COLORS.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${c}"/><circle cx="58" cy="22" r="10" fill="#fff" opacity=".55"/><path d="M0 80 30 40 50 62 62 50 80 70V80Z" fill="#fff" opacity=".35"/><text x="8" y="30" font-family="Segoe UI,sans-serif" font-size="16" font-weight="700" fill="#fff">${seed.slice(0, 3).toUpperCase()}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
const PRODUCTS: Record<string, any>[] = [
  ...(
    [
      ['Khối Tín dụng', 'Vay SME', 'SME-001', 'sme', '<b>Ưu tiên</b> quý 1', [5, 8, 6, 9, 12, 10]],
      ['Khối Tín dụng', 'Vay DN lớn', 'COR-002', 'corp', 'Theo dõi <mark>tập trung</mark>', [12, 11, 13, 9, 8, 7]],
      ['Khối Tín dụng', 'Thấu chi', 'OVD-003', 'ovd', '', [3, 4, 4, 6, 7, 9]],
      ['Khối Bán lẻ', 'Thẻ tín dụng', 'CRD-101', 'card', '<i>Gian lận</i> tăng', [4, 6, 9, 11, 14, 15]],
      ['Khối Bán lẻ', 'Vay tiêu dùng', 'CON-102', 'con', '', [8, 8, 7, 7, 6, 6]],
      ['Khối Hỗ trợ', 'Core banking', 'SYS-201', 'core', 'Nâng cấp <a href="https://example.com">v2</a>', [2, 2, 3, 2, 1, 1]],
    ] as const
  ).map(([block, name, code, img, note, trend], i) => ({ id: i + 1, block, name, code, img: thumb(img), note, trend, active: i % 3 !== 2, icon: ['data-bar', 'people', 'clock', 'shield-error', 'person', 'settings'][i] })),
  { id: 'note-1', block: '—', name: '', isNote: true, note: 'Ghi chú: dòng này gộp ngang toàn bộ các cột bằng colSpan', code: '', img: '', trend: [], active: false, icon: 'info' },
]
function RenderGrid() {
  const schema = useMemo<GridSchema>(
    () => ({
      rowKey: 'id',
      density: 'comfortable',
      columns: [
        { key: 'block', title: 'Khối (gộp dọc)', width: 150, merge: true, cellClass: () => 'font-semibold align-top', colSpan: (r) => (r.isNote ? 8 : 1), render: ({ row, value }) => (row.isNote ? <span className="text-fg-2 italic">{row.note}</span> : value) },
        { key: 'icon', title: 'Icon', width: 64, cell: 'icon' },
        { key: 'img', title: 'Ảnh', width: 70, cell: 'image', cellOptions: { width: 32, height: 32, rounded: true } },
        { key: 'name', title: 'Sản phẩm', width: 150 },
        { key: 'code', title: 'Mã vạch', width: 150, cell: 'barcode' },
        { key: 'note', title: 'Ghi chú (HTML)', width: 200, cell: 'html' },
        { key: 'trend', title: 'Xu hướng', width: 100, cell: 'sparkline' },
        { key: 'active', title: 'Hoạt động', width: 90, cell: 'boolean' },
      ],
    }),
    [],
  )
  const [risks] = useState(() => makeRisks(4))
  const custom = useMemo<GridSchema<Risk>>(
    () => ({
      rowKey: 'id',
      density: 'comfortable',
      columns: [
        { key: 'id', title: 'Mã', width: 100 },
        { key: 'owner', title: 'registerCell("risk-owner")', width: 260, cell: 'risk-owner' },
        { key: 'level', title: 'render()', width: 260, render: ({ row }) => <BongBadge appearance="tint" shape="rounded" color={LEVEL_MAP[row.level].color as any}>{LEVEL_MAP[row.level].label} · {row.likelihood}×{row.impact}</BongBadge> },
      ],
    }),
    [],
  )
  return (
    <>
      <BongDataGrid schema={schema} rows={PRODUCTS} />
      <div className="border-t border-stroke-2 p-3"><BongDataGrid schema={custom} rows={risks} /></div>
    </>
  )
}

// ═══════════════ 10. Tự sinh cột + công thức
const AUTO_ROWS = [
  { id: 1, ten_don_vi: 'Chi nhánh Hà Nội', plan: 12_500_000_000, actual: 13_100_000_000, ty_le_no_xau: 0.018, ngay_bao_cao: new Date(2026, 10, 30), dat_chi_tieu: true },
  { id: 2, ten_don_vi: 'Chi nhánh TP.HCM', plan: 18_000_000_000, actual: 16_200_000_000, ty_le_no_xau: 0.024, ngay_bao_cao: new Date(2026, 10, 30), dat_chi_tieu: false },
  { id: 3, ten_don_vi: 'Chi nhánh Đà Nẵng', plan: 6_200_000_000, actual: 6_900_000_000, ty_le_no_xau: 0.011, ngay_bao_cao: new Date(2026, 10, 30), dat_chi_tieu: true },
  { id: 4, ten_don_vi: 'Chi nhánh Cần Thơ', plan: 4_800_000_000, actual: 3_900_000_000, ty_le_no_xau: 0.032, ngay_bao_cao: new Date(2026, 10, 30), dat_chi_tieu: false },
]
function ExprGrid() {
  const [rows, setRows] = useState<Record<string, any>[]>(AUTO_ROWS)
  const auto = useMemo<GridSchema>(() => ({ rowKey: 'id', autoColumns: true, columns: [], toolbar: { search: false, filter: false, group: false, columns: true, density: false, export: false, computed: true } }), [])
  const expr = useMemo<GridSchema>(
    () => ({
      rowKey: 'id',
      summary: true,
      conditionalFormats: [
        { type: 'colorScale', column: 'pct', colors: ['#fde7d9', '#fff4ce', '#dff6dd'] },
        { type: 'expression', columns: ['result'], expression: 'actual < plan', style: { color: 'var(--bong-danger)', fontWeight: '600' } },
      ],
      columns: [
        { key: 'ten_don_vi', title: 'Đơn vị', width: 180 },
        { key: 'plan', title: 'Kế hoạch', width: 130, cell: 'currency', cellOptions: { compact: true }, aggregate: 'sum' },
        { key: 'actual', title: 'Thực hiện', width: 130, cell: 'currency', cellOptions: { compact: true }, aggregate: 'sum' },
        { key: 'pct', title: '% HT = actual / plan', width: 170, cell: 'percent', expression: 'actual / plan', aggregateExpression: 'SUM(actual) / SUM(plan)' },
        { key: 'gap', title: 'Chênh lệch = actual − plan', width: 200, cell: 'currency', cellOptions: { compact: true, negativeRed: true }, expression: 'actual - plan', aggregate: 'sum' },
        { key: 'result', title: 'IF(actual >= plan, …)', width: 170, expression: 'IF(actual >= plan, "Đạt", "Không đạt")' },
      ],
    }),
    [],
  )
  return (
    <>
      <BongDataGrid schema={auto} rows={rows} onRowsChange={setRows} />
      <div className="border-t border-stroke-2" />
      <BongDataGrid schema={expr} rows={rows} onRowsChange={setRows} />
    </>
  )
}

// ═══════════════ 11. Đa ngôn ngữ / RTL / responsive
function I18nGrid() {
  const [locale, setLocale] = useState<'vi-VN' | 'en-US'>('vi-VN')
  const [rtl, setRtl] = useState(false)
  const [w, setW] = useState(100)
  const [rows] = useState(() => makeRisks(8, 9))
  const vi = locale === 'vi-VN'
  const schema = useMemo<GridSchema<Risk>>(
    () => ({
      rowKey: 'id',
      responsive: 640,
      summary: true,
      selection: 'multiple',
      toolbar: { search: true, filter: false, group: false, columns: false, density: false, export: false },
      columns: [
        { key: 'id', title: vi ? 'Mã' : 'ID', width: 100 },
        { key: 'title', title: vi ? 'Rủi ro' : 'Risk', width: 230, ellipsis: true },
        { key: 'loss', title: vi ? 'Tổn thất' : 'Loss', width: 150, cell: 'currency', cellOptions: { currency: vi ? 'VND' : 'USD' }, aggregate: 'sum' },
        { key: 'progress', title: vi ? 'Tiến độ' : 'Progress', width: 100, cell: 'percent' },
        { key: 'due', title: vi ? 'Hạn' : 'Due', width: 120, cell: 'datetime' },
        { key: 'kri', title: 'KRI', width: 70, cell: 'boolean' },
      ],
    }),
    [vi],
  )
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 border-b border-stroke-2 bg-surface-2 px-3 py-2 text-200">
        <BongRadioGroup value={locale} onChange={setLocale} layout="horizontal" options={[{ label: 'Tiếng Việt (vi-VN)', value: 'vi-VN' }, { label: 'English (en-US)', value: 'en-US' }]} />
        <BongSwitch checked={rtl} onChange={setRtl} label="RTL" />
        <label className="flex items-center gap-2">Độ rộng khung <input type="range" min={30} max={100} value={w} onChange={(e) => setW(Number(e.target.value))} className="accent-[var(--bong-brand)]" /> {w}%</label>
      </div>
      <div className="bg-canvas p-3">
        <div className="transition-[width]" style={{ width: `${w}%` }}>
          <BongDataGrid schema={schema} rows={rows} locale={locale} dir={rtl ? 'rtl' : 'ltr'} />
        </div>
      </div>
    </>
  )
}

const CODE = {
  group: `{
  groupBy: ['block', 'level'],    // nhóm nhiều cấp (kéo đổi thứ tự trong group panel)
  groupPanel: true,               // kéo tiêu đề cột vào để nhóm động
  groupFooter: true,              // dòng cộng (subtotal) cuối mỗi nhóm
  summary: true,                  // grand total — bấm ô tổng để đổi SUM/AVG/COUNT/MIN/MAX
  columns: [
    { key: 'cnt', value: () => 1, aggregate: 'count' },
    { key: 'rate', aggregateExpression: 'AVG(rate)' },
  ],
}`,
  tree: `{
  mode: 'tree',
  hasChildren: (r) => r.lazy,
  loadChildren: async (r) => (await api.get(\`/units/\${r.id}/teams\`)).data,   // lazy load
  columns: [
    { key: 'budget', cell: 'currency', aggregate: 'sum' },              // dòng cha tự cộng
    { key: 'used', cell: 'progress', expression: 'spent / budget',
      aggregateExpression: 'SUM(spent) / SUM(budget)' },
  ],
}`,
  master: `<BongDataGrid schema={master} rows={risks} onRowsChange={setRisks}
  renderDetail={(row) => <BongDataGrid schema={actionsSchema} rows={actionsOf(row.id)} />} />`,
  big: `{
  virtual: true,          // vẽ ~40 dòng đang thấy dù có 100.000 dòng
  virtualColumns: true,   // chỉ vẽ cột đang thấy (header 1 tầng)
  columns: [ …31 cột ],
}
<BongDataGrid schema={schema} rows={rows} height={480} />`,
  server: `const dataSource: DataSource<Risk> = async ({ page, pageSize, sort, filter, search, signal }) => {
  const res = await fetch(\`/api/risks?\${qs({ page, pageSize, sort, search })}\`, {
    method: 'POST', body: JSON.stringify(filter), signal,       // request cũ tự huỷ
  })
  const { items, total } = await res.json()
  return { rows: items, total }
}
<BongDataGrid schema={{ pagination: { mode: 'infinite' }, … }} dataSource={dataSource} />`,
  live: `{ flashChanges: true }
grid.current.applyTransaction({ update: [{ id: 'VCB', price: 92300 }], add: [...], remove: ['STB'] })`,
  row: `{
  editMode: 'row',                         // sửa cả dòng, ✓ lưu / ✗ huỷ ở cột #
  rowValidate: (r) => r.status === 'closed' && r.progress < 1 ? 'Chỉ đóng khi đạt 100%' : null,
  toolbar: { bulkEdit: true, undo: true },
  columns: [
    { key: 'title', rules: [{ type: 'minLength', value: 6 }, { type: 'maxLength', value: 80 }] },
    { key: 'progress', cell: 'percent', rules: [{ type: 'max', value: 1, message: 'Tối đa 100%' }] },
    { key: 'code', rules: [{ type: 'pattern', value: /^[A-Z]{2}-\\d{3}$/, message: 'Dạng AB-123' }] },
  ],
}`,
  render: `columns: [
  { key: 'block', merge: true },                                  // gộp dọc ô trùng giá trị
  { key: 'block', colSpan: (r) => r.isNote ? 8 : 1 },             // gộp ngang
  { key: 'img', cell: 'image', cellOptions: { rounded: true } },
  { key: 'code', cell: 'barcode' },                              // Code 128
  { key: 'note', cell: 'html' },                                 // HTML đã lọc an toàn
  { key: 'owner', cell: 'risk-owner' },                          // registerCell('risk-owner', Comp)
  { key: 'x', render: ({ row }) => <MyComp row={row} /> },
]`,
  auto: `{ autoColumns: true, columns: [] }           // suy kiểu cột từ dữ liệu
{ key: 'pct', expression: 'actual / plan', aggregateExpression: 'SUM(actual) / SUM(plan)' }
{ key: 'result', expression: 'IF(actual >= plan, "Đạt", "Không đạt")' }
conditionalFormats: [{ type: 'colorScale', column: 'pct', colors: ['#fde7d9', '#fff4ce', '#dff6dd'] }]`,
  i18n: `<BongDataGrid schema={{ responsive: 640, … }} locale="en-US" dir="rtl" messages={{ search: 'Find…' }} />`,
}

export function DataGridDemos() {
  return (
    <>
      <DocExample id="dg-full" title="1. Lưới báo cáo đầy đủ" desc="Toolbar · header 2 tầng · sort nhiều cột (Shift) · lọc theo cột · bộ lọc nâng cao · chọn vùng ô (kéo chuột / Shift + mũi tên) + thanh trạng thái Tổng/TB · copy/paste với Excel · hoàn tác · sửa ô + kiểm tra · định dạng có điều kiện · dòng chi tiết · menu chuột phải · phân trang · nhập/xuất · cột tính toán." code={FULL_CODE} padded={false}><FullGrid /></DocExample>
      <DocExample id="dg-group" title="2. Nhóm động · subtotal · grand total" desc="Kéo tiêu đề cột vào thanh nhóm để thêm cấp; kéo chip để đổi thứ tự; bấm chip để đảo chiều. Bấm ô ở dòng Tổng cộng để đổi phép tổng hợp." code={CODE.group} padded={false}><GroupGrid /></DocExample>
      <DocExample id="dg-tree" title="3. TreeGrid · lazy loading" desc="Dòng cha tự tổng hợp từ con. Mở “Khối …” lần đầu sẽ tải tổ con từ server (giả lập 0,7 s)." code={CODE.tree} padded={false}><TreeGrid /></DocExample>
      <DocExample id="dg-master" title="4. Master–detail (bảng lồng bảng)" desc="Mỗi rủi ro mở ra bảng hành động khắc phục — bảng con cũng sửa được." code={CODE.master} padded={false}><MasterDetail /></DocExample>
      <DocExample id="dg-big" title="5. 100.000 dòng × 31 cột — virtual hoá dòng & cột" desc="Chỉ vẽ phần đang nhìn thấy. Sort / lọc / tìm kiếm / tổng hợp vẫn chạy trên toàn bộ dữ liệu." code={CODE.big} padded={false}><BigGrid /></DocExample>
      <DocExample id="dg-server" title="6. Server-side · huỷ request · tìm kiếm debounce · cuộn vô hạn" desc="5.000 bản ghi nằm “trên server”. Gõ tìm kiếm nhanh hoặc đổi sort liên tục: request cũ bị huỷ (aborted)." code={CODE.server} padded={false}><ServerGrid /></DocExample>
      <DocExample id="dg-live" title="7. Cập nhật realtime" desc="applyTransaction() + flashChanges: ô vừa đổi nhấp nháy vàng." code={CODE.live} padded={false}><LiveGrid /></DocExample>
      <DocExample id="dg-row" title="8. Sửa theo dòng · sửa hàng loạt · quy tắc kiểm tra" desc="Bấm đúp vào dòng để sửa cả dòng (✓ / ✗ ở cột #, Enter lưu, Esc huỷ). Chọn nhiều dòng rồi “Sửa hàng loạt”. Thử đóng rủi ro khi tiến độ < 100%." code={CODE.row} padded={false}><RowEditGrid /></DocExample>
      <DocExample id="dg-render" title="9. Renderer · gộp ô dọc / ngang" desc="image, barcode (Code 128), html (lọc an toàn), icon, sparkline, boolean; merge: true gộp ô trùng; colSpan gộp ngang." code={CODE.render} padded={false}><RenderGrid /></DocExample>
      <DocExample id="dg-auto" title="10. Tự sinh cột · cột công thức · cột động" desc="Bảng trên: columns rỗng + autoColumns. Bấm “Thêm cột tính toán” để tạo cột mới bằng công thức. Bảng dưới: expression / aggregateExpression / colorScale." code={CODE.auto} padded={false}><ExprGrid /></DocExample>
      <DocExample id="dg-i18n" title="11. Đa ngôn ngữ · RTL · responsive" desc="Đổi locale (số, ngày, tiền tệ, chuỗi giao diện), bật RTL, thu hẹp khung < 640 px để chuyển sang dạng thẻ." code={CODE.i18n} padded={false}><I18nGrid /></DocExample>
    </>
  )
}
