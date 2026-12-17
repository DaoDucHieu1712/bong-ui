import { useMemo, useState } from 'react'
import {
  BongAvatar, BongBadge, BongButton, BongCheckbox, BongDataGrid, BongDialog, BongDivider, BongInput, BongMenu, BongPagination, BongSortable,
  BongTable, BongTag, BongTree, cx, toast, type GridSchema, type TableColumn, type TableKey, type TreeKey,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { EXAMPLE_TITLES, FEATURES, type Feature } from '../gridFeatures'
import { ROW_MENU } from './inputs'
import { L, levelBadge, LV, orgTree, RISKS, statusText, ValueBox, type Risk } from './shared'

const STATUS_DOT = { open: 'bg-brand', mitigating: 'bg-orange', closed: 'bg-success' }
const TABLE_CODE = `const columns: TableColumn<Risk>[] = [
  { key: 'id', title: 'Mã', width: 96, fixed: 'left', sortable: true },
  { key: 'title', title: 'Rủi ro', width: 260, ellipsis: true },
  { key: 'level', title: 'Mức độ', render: (row) => <BongBadge …>{…}</BongBadge> },
  { key: 'loss', title: 'Tổn thất (VND)', type: 'number', sortable: true },
  { key: 'due', title: 'Hạn', type: 'date', sortable: true },
]

<BongTable columns={columns} rows={rows} selectionMode="multiple"
  selected={ids} onSelectedChange={setIds} maxHeight={420} size="small" />`

export function TableDemo() {
  const [selected, setSelected] = useState<TableKey[]>(['RR-1025'])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState(['Tín dụng', 'Quý này', 'Mức độ: Cao'])
  const [quick, setQuick] = useState<'all' | 'mine' | 'overdue'>('all')
  const [confirm, setConfirm] = useState(false)
  const columns: TableColumn<Risk>[] = [
    { key: 'id', title: 'Mã', width: 96, sortable: true, fixed: 'left', render: (_r, v) => <a className="bong-link" href="#" onClick={(e) => e.preventDefault()}>{v}</a> },
    { key: 'title', title: 'Rủi ro', width: 260, minWidth: 240, sortable: true, ellipsis: true },
    { key: 'dept', title: 'Đơn vị', sortable: true, minWidth: 160 },
    { key: 'owner', title: 'Người phụ trách', minWidth: 180, render: (_r, v) => <span className="inline-flex items-center gap-2"><BongAvatar name={v} size={24} />{v}</span> },
    { key: 'level', title: 'Mức độ', width: 130, sortable: true, sortValue: (r) => LV.indexOf(r.level), render: (r) => <BongBadge appearance="tint" shape="rounded" color={levelBadge[r.level].color}>{levelBadge[r.level].text}</BongBadge> },
    { key: 'score', title: 'Điểm', type: 'number', width: 80, sortable: true },
    { key: 'loss', title: 'Tổn thất ước tính (VND)', type: 'number', width: 190, sortable: true },
    { key: 'due', title: 'Hạn xử lý', type: 'date', width: 120, sortable: true },
    { key: 'status', title: 'Trạng thái', width: 140, render: (r) => <span className="inline-flex items-center gap-1.5"><i className={cx('size-2 rounded-full', STATUS_DOT[r.status])} />{statusText[r.status]}</span> },
    {
      key: 'actions', title: '', width: 56, align: 'center',
      render: (r) => (
        <BongMenu items={ROW_MENU} placement="bottom-end" onSelect={(k) => (k === 'delete' ? setConfirm(true) : toast.info(r.id, `Thao tác “${ROW_MENU.find((m) => m.key === k)?.label}”`))}>
          {({ toggle, aria }) => <BongButton appearance="subtle" size="small" icon="more" aria-label="Thao tác" {...aria} onClick={(e) => (e.stopPropagation(), toggle())} />}
        </BongMenu>
      ),
    },
  ]
  const simple: TableColumn<Risk>[] = [
    { key: 'id', title: 'Mã', width: 96 },
    { key: 'title', title: 'Rủi ro' },
    { key: 'score', title: 'Điểm', type: 'number', width: 80 },
    { key: 'loss', title: 'Tổn thất (VND)', type: 'number', width: 160 },
    { key: 'due', title: 'Hạn', type: 'date', width: 120 },
  ]
  const paged = RISKS.slice((page - 1) * size, page * size)
  return (
    <>
      <DocExample title="Sổ đăng ký rủi ro" desc="Sort, chọn nhiều, cột Mã cố định, render tuỳ biến ô, loading, phân trang." padded={false} code={TABLE_CODE}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3 pb-2">
          <div className="flex flex-wrap items-center gap-1.5" data-tour="table-toolbar">
            {(['all', 'mine', 'overdue'] as const).map((q) => (
              <BongTag key={q} clickable shape="circular" size="small" appearance={quick === q ? 'brand' : 'outline'} selected={quick === q} onClick={() => setQuick(q)}>{{ all: 'Tất cả', mine: 'Của tôi', overdue: 'Quá hạn' }[q]}</BongTag>
            ))}
            <BongDivider vertical />
            {filters.map((f) => <BongTag key={f} dismissible size="small" onDismiss={() => setFilters(filters.filter((x) => x !== f))}>{f}</BongTag>)}
          </div>
          <div className="flex items-center gap-2">
            {selected.length > 0 && <span className="text-200 text-fg-3">Đã chọn {selected.length}</span>}
            <BongButton appearance="subtle" icon="refresh" onClick={() => (setLoading(true), setTimeout(() => setLoading(false), 1200))}>Tải lại</BongButton>
          </div>
        </div>
        <BongTable columns={columns} rows={paged} rowKey="id" selectionMode="multiple" selected={selected} onSelectedChange={setSelected} loading={loading} maxHeight={420} size="small" />
        <div className="border-t border-stroke-2 px-4 py-2.5"><BongPagination page={page} pageSize={size} total={RISKS.length} pageSizes={[10, 20, 50]} onChange={(p, s) => (setPage(p), setSize(s))} /></div>
      </DocExample>
      <DocExample title="Gọn — bordered, striped, extra-small" padded={false}>
        <BongTable
          columns={simple}
          rows={RISKS.slice(0, 6)}
          size="extra-small"
          striped
          bordered
          footer={<tr><td colSpan={3}>Tổng</td><td style={{ textAlign: 'right' }}>{new Intl.NumberFormat('vi-VN').format(RISKS.slice(0, 6).reduce((s, r) => s + r.loss, 0))}</td><td /></tr>}
        />
      </DocExample>
      <DocExample title="Rỗng"><BongTable columns={simple} rows={[]} emptyText="Chưa có rủi ro nào trong kỳ này" /></DocExample>
      <BongDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Xoá rủi ro?"
        size="small"
        type="alert"
        footer={(close) => (
          <>
            <BongButton onClick={close}>Hủy</BongButton>
            <BongButton appearance="danger" onClick={() => (close(), toast.success('Đã xoá'))}>Xoá</BongButton>
          </>
        )}
      >
        Rủi ro sẽ bị xoá vĩnh viễn cùng toàn bộ hành động khắc phục. Bạn không thể hoàn tác.
      </BongDialog>
    </>
  )
}

export function FeaturesDemo({ go }: { go: (k: string) => void }) {
  const goExample = (id: string) => {
    go('datagrid')
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 200)
  }
  const schema = useMemo<GridSchema<Feature>>(
    () => ({
      rowKey: 'no',
      groupBy: ['group'],
      groupLabel: (_f, v, rows) => `${v} — ${rows.length} chức năng`,
      density: 'compact',
      toolbar: { search: true, filter: true, group: false, columns: false, density: false, export: ['xlsx', 'pdf'] },
      exportFilename: 'bongui-datagrid-134-chuc-nang',
      title: '134 chức năng',
      columns: [
        { key: 'no', title: '#', width: 56, cell: 'number', align: 'center' },
        { key: 'name', title: 'Chức năng', width: 240, cellClass: () => 'font-semibold' },
        { key: 'how', title: 'Cách dùng / API', width: 520, wrap: true },
        {
          key: 'ex', title: 'Ví dụ', width: 150, filter: 'set', format: (v: string) => EXAMPLE_TITLES[v] ?? v,
          render: ({ value }) => <a className="bong-link" href="#/datagrid" onClick={(e) => (e.preventDefault(), goExample(value))}>{EXAMPLE_TITLES[value] ?? value}</a>,
        },
        { key: 'group', title: 'Nhóm', width: 10, hidden: true },
      ],
    }),
    [],
  )
  return <BongDataGrid schema={schema} rows={FEATURES} height={720} />
}

export function PaginationDemo() {
  const [page, setPage] = useState(7)
  return (
    <>
      <DocExample title="Đầy đủ" code={'<BongPagination page={page} pageSize={size} total={total} onChange={(p, s) => { setPage(p); setSize(s) }} />'}>
        <BongPagination page={page} pageSize={20} total={1245} onChange={setPage} />
      </DocExample>
      <DocExample title="Small, không chọn số dòng"><BongPagination page={page} pageSize={20} total={1245} size="small" showPageSize={false} onChange={setPage} /></DocExample>
    </>
  )
}

export function BadgeDemo() {
  return (
    <>
      <DocExample title="Mức độ rủi ro (tint)" code={'<BongBadge appearance="tint" color="danger" shape="rounded">Nghiêm trọng</BongBadge>'}>
        <div className={L.row}>{Object.entries(levelBadge).map(([k, b]) => <BongBadge key={k} appearance="tint" shape="rounded" color={b.color}>{b.text}</BongBadge>)}</div>
      </DocExample>
      <DocExample title="Kiểu hiển thị">
        {(['filled', 'tint', 'outline', 'ghost'] as const).map((a) => (
          <div key={a} className={L.row}>
            <span className="w-17.5 text-200 text-fg-3">{a}</span>
            {(['brand', 'danger', 'severe', 'warning', 'success', 'important', 'informative'] as const).map((c) => <BongBadge key={c} appearance={a} color={c} shape="rounded">{c}</BongBadge>)}
          </div>
        ))}
      </DocExample>
      <DocExample title="Số đếm & chấm">
        <div className={L.row}><BongBadge color="danger" count={5} /><BongBadge color="danger" count={150} /><BongBadge count={0} hideZero={false} color="informative" /><BongBadge dot color="success" /><BongBadge color="important" icon="star" size="large">Ưu tiên</BongBadge></div>
      </DocExample>
    </>
  )
}

export function TagDemo() {
  const init = ['Tín dụng', 'Quý này', 'Mức độ: Cao']
  const [filters, setFilters] = useState(init)
  const [quick, setQuick] = useState<'all' | 'mine' | 'overdue'>('all')
  return (
    <>
      <DocExample title="Bộ lọc đang áp dụng" code={'<BongTag dismissible onDismiss={() => remove(f)}>{f}</BongTag>'}>
        <div className={L.row}>
          {filters.map((f) => <BongTag key={f} dismissible onDismiss={() => setFilters(filters.filter((x) => x !== f))}>{f}</BongTag>)}
          {filters.length < 3 && <BongButton size="small" appearance="transparent" onClick={() => setFilters(init)}>Khôi phục</BongButton>}
        </div>
      </DocExample>
      <DocExample title="Chip lọc nhanh">
        <div className={L.row}>
          {(['all', 'mine', 'overdue'] as const).map((q) => <BongTag key={q} clickable shape="circular" appearance={quick === q ? 'brand' : 'outline'} selected={quick === q} onClick={() => setQuick(q)}>{{ all: 'Tất cả', mine: 'Của tôi', overdue: 'Quá hạn' }[q]}</BongTag>)}
        </div>
      </DocExample>
      <DocExample title="Kiểu & kích thước">
        <div className={L.row}><BongTag icon="document">Filled</BongTag><BongTag appearance="outline" icon="person" dismissible>Trần Thị Bình</BongTag><BongTag appearance="brand">Brand</BongTag><BongTag size="small">Small</BongTag><BongTag size="extra-small">Extra small</BongTag><BongTag disabled dismissible>Disabled</BongTag></div>
      </DocExample>
    </>
  )
}

export function AvatarDemo() {
  return (
    <>
      <DocExample title="Tên tiếng Việt & trạng thái" code={'<BongAvatar name="Đào Đức Hiếu" presence="available" />'}>
        <div className={L.row}>
          <BongAvatar name="Đào Đức Hiếu" size={48} presence="available" />
          <BongAvatar name="Nguyễn Văn An" size={40} presence="busy" />
          <BongAvatar name="Trần Thị Bình" size={40} presence="away" />
          <BongAvatar name="Lê Hoàng Cường" size={40} presence="dnd" />
          <BongAvatar name="Phạm Minh Đức" size={40} presence="offline" />
          <BongAvatar name="Vũ Thu Hà" size={40} presence="out-of-office" />
        </div>
      </DocExample>
      <DocExample title="Kích thước, hình dạng, màu">
        <div className={L.row}>
          {([20, 24, 32, 40, 56, 72] as const).map((s) => <BongAvatar key={s} name="Vũ Thu Hà" size={s} />)}
          <BongAvatar name="Khối Tín dụng" shape="square" size={40} />
          <BongAvatar name="Khối Tín dụng" color="brand" size={40} active />
          <BongAvatar size={40} />
        </div>
      </DocExample>
    </>
  )
}

export function TreeDemo() {
  const [sel, setSel] = useState<TreeKey | null>('credit-appr')
  const [checked, setChecked] = useState<TreeKey[]>(['retail-card', 'retail-digital', 'ops'])
  const [q, setQ] = useState('')
  const panel = 'flex max-h-105 flex-col gap-2 overflow-auto rounded-lg border border-stroke-2 p-2'
  return (
    <>
      <DocExample title="Chọn một node + tìm kiếm" desc="Gõ “chi nhanh” hoặc “the” — tự mở nhánh và highlight." code={'<BongTree nodes={orgTree} selected={key} onSelectedChange={setKey} filter={q} />'}>
        <div className="grid grid-cols-[360px_1fr] items-start gap-6">
          <div className={panel}>
            <BongInput value={q} onChange={setQ} icon="search" placeholder="Tìm đơn vị…" clearable size="small" />
            <BongTree nodes={orgTree} selected={sel} onSelectedChange={setSel} filter={q} expanded={EXPANDED} />
          </div>
          <ValueBox label="selected">{String(sel)}</ValueBox>
        </div>
      </DocExample>
      <DocExample title="Checkbox cascade">
        <div className="grid grid-cols-[360px_1fr] items-start gap-6">
          <div className={panel}><BongTree nodes={orgTree} checkable checked={checked} onCheckedChange={setChecked} defaultExpandAll /></div>
          <ValueBox label="checked (node lá)">{JSON.stringify(checked)}</ValueBox>
        </div>
      </DocExample>
    </>
  )
}
const EXPANDED = ['hq', 'biz', 'credit']

interface KCard { id: string; title: string; level: Risk['level']; owner: string }
const toCard = (r: Risk): KCard => ({ id: r.id, title: r.title, level: r.level, owner: r.owner })
const KANBAN_COLS = [
  { key: 'open', title: 'Mới', color: 'var(--bong-brand)' },
  { key: 'mitigating', title: 'Đang xử lý', color: '#f7630c' },
  { key: 'closed', title: 'Đã đóng', color: 'var(--bong-success)' },
] as const
export function SortableDemo() {
  const [board, setBoard] = useState<Record<string, KCard[]>>({ open: RISKS.slice(0, 4).map(toCard), mitigating: RISKS.slice(4, 7).map(toCard), closed: RISKS.slice(7, 9).map(toCard) })
  const [cols, setCols] = useState([
    { id: 'id', label: 'Mã rủi ro', on: true },
    { id: 'title', label: 'Tên rủi ro', on: true },
    { id: 'dept', label: 'Đơn vị', on: true },
    { id: 'owner', label: 'Người phụ trách', on: false },
    { id: 'score', label: 'Điểm rủi ro', on: true },
    { id: 'loss', label: 'Tổn thất ước tính', on: true },
  ])
  const [prio, setPrio] = useState(['Tín dụng', 'Vận hành', 'Thị trường', 'Thanh khoản', 'Tuân thủ'])
  return (
    <>
      <DocExample
        title="Kanban — kéo giữa các cột"
        desc="Cùng group thì kéo qua lại được. Bàn phím: focus thẻ rồi Alt + ↑ ↓."
        bg="canvas"
        code={`<BongSortable items={board.open} group="risk" onChange={(items, ev) => save(items, ev)}
  renderItem={(item) => <RiskCard risk={item} />} />`}
      >
        <div className="grid grid-cols-3 items-start gap-4">
          {KANBAN_COLS.map((c) => (
            <div key={c.key} className="flex flex-col gap-2 rounded-lg bg-surface-4 p-2.5">
              <div className="flex items-center gap-2 px-1 py-0.5 font-semibold">
                <span className="size-2 rounded-full" style={{ background: c.color }} />
                {c.title}
                <BongBadge appearance="tint" color="informative" size="small">{board[c.key].length}</BongBadge>
              </div>
              {/* cập nhật kiểu hàm: kéo giữa 2 cột gọi onChange 2 lần liên tiếp */}
              <BongSortable
                items={board[c.key]}
                group="risk"
                gap={8}
                className="min-h-30"
                aria-label={c.title}
                empty="Thả rủi ro vào đây"
                onChange={(items, ev) => {
                  setBoard((b) => ({ ...b, [c.key]: items }))
                  if (ev.type === 'add') toast.success(`${ev.item.id} → ${c.title}`)
                }}
                renderItem={(item) => (
                  <div className="flex flex-col gap-1.5 rounded-md bg-surface px-3 py-2.5 shadow-2 hover:shadow-8">
                    <div className="flex items-center justify-between"><span className="bong-link text-200">{item.id}</span><BongBadge appearance="tint" shape="rounded" size="small" color={levelBadge[item.level].color}>{levelBadge[item.level].text}</BongBadge></div>
                    <div className="text-[13px] leading-[18px] font-semibold">{item.title}</div>
                    <div className="flex items-center gap-1.5 text-200 text-fg-3"><BongAvatar name={item.owner} size={20} /><span>{item.owner}</span></div>
                  </div>
                )}
              />
            </div>
          ))}
        </div>
      </DocExample>
      <DocExample title="Sắp xếp cột báo cáo — có tay cầm" desc="handle: chỉ kéo bằng ⋮⋮ để vẫn bấm được checkbox.">
        <div className="grid grid-cols-2 items-start gap-6">
          <BongSortable
            items={cols}
            onChange={setCols}
            handle
            showHandle
            gap={2}
            className="max-w-90"
            renderItem={(item, i) => (
              <div className="flex items-center justify-between rounded border border-stroke-2 bg-surface ps-0.5 pe-2.5">
                <BongCheckbox checked={item.on} label={item.label} onChange={(on) => setCols(cols.map((c) => (c.id === item.id ? { ...c, on } : c)))} />
                <span className="text-200 text-fg-3">#{i + 1}</span>
              </div>
            )}
          />
          <ValueBox label="Thứ tự xuất báo cáo">{cols.filter((c) => c.on).map((c) => c.id).join(' → ')}</ValueBox>
        </div>
      </DocExample>
      <DocExample title="Ngang — thứ tự ưu tiên">
        <BongSortable items={prio} onChange={setPrio} direction="horizontal" itemKey={(x) => x} gap={8} renderItem={(item, i) => <BongTag appearance="outline" icon="arrow-sort">{i + 1}. {item}</BongTag>} />
      </DocExample>
    </>
  )
}
