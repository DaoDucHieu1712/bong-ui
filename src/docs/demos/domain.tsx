import { useState } from 'react'
import {
  BongAvatar, BongBadge, BongGantt, BongGrid, BongKanban, BongKpiCard, BongPivotTable, BongRiskMatrix, moveKanbanItem, readableVND, riskLevel, riskScore, riskStyle, toast,
  type GanttTask, type KanbanItem, type RiskPoint,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { RISKS } from './shared'

const POINTS: (RiskPoint & { owner: string; dept: string })[] = RISKS.slice(0, 40).map((r, i) => ({
  id: r.id,
  title: r.title,
  owner: r.owner,
  dept: r.dept,
  likelihood: 1 + ((i * 7 + 3) % 5),
  impact: 1 + ((i * 11 + 1) % 5),
}))

export function RiskMatrixDemo() {
  const [cell, setCell] = useState<[number, number] | null>(null)
  const [list, setList] = useState(POINTS)
  return (
    <DocExample id="matrix-demo" title="Bấm ô để lọc danh sách" desc="Tab vào ma trận, dùng ← → ↑ ↓ rồi Enter. Bấm lại ô đang chọn để bỏ lọc." code={'<BongRiskMatrix items={risks} selected={cell} onSelect={(c, items) => (setCell(c), setList(items))} />'}>
      <div className="flex flex-wrap items-start gap-6">
        <BongRiskMatrix items={POINTS} selected={cell} onSelect={(c, items) => (setCell(c), setList(items as typeof POINTS))} />
        <div className="min-w-60 flex-1">
          <div className="mb-2 text-300 font-semibold" aria-live="polite">
            {cell ? `Khả năng ${cell[0]} × ảnh hưởng ${cell[1]}: ${list.length} rủi ro` : `Tất cả: ${list.length} rủi ro`}
          </div>
          <ul tabIndex={0} aria-label="Danh sách rủi ro" className="m-0 flex max-h-80 list-none flex-col gap-1 overflow-auto p-0 bong-scroll focus-visible:outline-none focus-visible:ring-fluent">
            {[...list].sort((a, b) => riskScore(b.likelihood, b.impact) - riskScore(a.likelihood, a.impact)).map((r) => {
              const sc = riskScore(r.likelihood, r.impact)
              return (
                <li key={r.id} className="flex items-center gap-2 rounded px-2 py-1 text-300 hover:bg-hover">
                  <span className="grid h-6 min-w-8 place-items-center rounded text-200 font-semibold tabular-nums" style={riskStyle(sc)}>{sc}</span>
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="text-200 text-fg-3">{riskLevel(sc).vi}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </DocExample>
  )
}

export function KpiDemo() {
  return (
    <DocExample id="kpi-demo" title="Hàng chỉ số đầu dashboard" bg="canvas" code={'<BongKpiCard label="Tỷ lệ nợ xấu" value="3,6%" delta={0.4} goodWhen="down" status="danger" trend={[…]} />'}>
      <BongGrid minItemWidth={230} gap="m">
        <BongKpiCard label="Rủi ro đang mở" value="128" delta={4.9} goodWhen="down" trend={[110, 114, 119, 117, 122, 128]} onClick={() => toast.info('Mở danh sách rủi ro')} />
        <BongKpiCard label="Tổn thất luỹ kế" value={readableVND(6.1e9)} delta={-12.3} goodWhen="down" compareLabel="so với 2025" trend={[0.9, 1.4, 2.6, 4.1, 5.2, 6.1]} target={{ value: 0.61, label: 'Đã dùng 61% hạn mức 10 tỷ' }} />
        <BongKpiCard label="Tỷ lệ nợ xấu SME" value="3,6%" delta={0.4} formatDelta={(d) => `${d > 0 ? '+' : ''}${d.toLocaleString('vi-VN')} điểm %`} goodWhen="down" status="danger" trend={[2.9, 3.1, 3.0, 3.4, 3.5, 3.6]} />
        <BongKpiCard label="Hành động đúng hạn" value="87%" delta={3} status="good" target={{ value: 0.87 / 0.9, label: 'Mục tiêu 90%' }} />
      </BongGrid>
    </DocExample>
  )
}

const LOSS = RISKS.slice(0, 64).map((r, i) => ({ ...r, quarter: `Q${1 + ((i >> 2) % 4)}`, category: ['Tín dụng', 'Vận hành', 'Thị trường', 'Pháp lý'][i % 4], level: riskLevel(riskScore(1 + ((i * 7 + 3) % 5), 1 + ((i * 11 + 1) % 5))).vi, amount: Math.round(((i * 37) % 23) + 2) * 1e8 }))
export function PivotDemo() {
  return (
    <DocExample id="pivot-demo" title="Tổn thất theo khối › loại × quý" desc="Đổi chiều hàng / cột / giá trị / phép tổng hợp trên thanh cấu hình. Thu gọn nhóm bằng nút mũi tên." code={'<BongPivotTable data={rows} fields={fields} defaultConfig={{ rows: ["dept", "category"], column: "quarter", value: "amount", aggregate: "sum" }} heat />'}>
      <BongPivotTable
        data={LOSS}
        heat
        format={(v, a) => (a === 'count' ? v.toLocaleString('vi-VN') : readableVND(v))}
        fields={[
          { key: 'dept', label: 'Khối' },
          { key: 'category', label: 'Loại' },
          { key: 'quarter', label: 'Quý' },
          { key: 'level', label: 'Mức độ' },
          { key: 'owner', label: 'Phụ trách' },
          { key: 'amount', label: 'Tổn thất', numeric: true },
        ]}
        defaultConfig={{ rows: ['dept', 'category'], column: 'quarter', value: 'amount', aggregate: 'sum' }}
      />
    </DocExample>
  )
}

const d = (m: number, day: number) => new Date(2026, m - 1, day)
const TASKS: GanttTask[] = [
  { id: 'a1', group: 'RR-1024 · Tín dụng vượt hạn mức', name: 'Rà soát hồ sơ phê duyệt', start: d(10, 20), end: d(11, 10), progress: 1, owner: 'Nguyễn Văn An' },
  { id: 'a2', group: 'RR-1024 · Tín dụng vượt hạn mức', name: 'Điều chỉnh quy trình phân quyền', start: d(11, 11), end: d(12, 5), progress: 0.6, owner: 'Trần Thị Bình', dependsOn: ['a1'] },
  { id: 'a3', group: 'RR-1024 · Tín dụng vượt hạn mức', name: 'Đào tạo cán bộ', start: d(12, 8), end: d(12, 26), progress: 0.2, owner: 'Lê Hoàng Cường', dependsOn: ['a2'] },
  { id: 'm1', group: 'RR-1024 · Tín dụng vượt hạn mức', name: 'Báo cáo HĐQT', start: d(12, 30), end: d(12, 30), milestone: true, dependsOn: ['a3'] },
  { id: 'b1', group: 'RR-1026 · Gián đoạn core banking', name: 'Kiểm thử DR site', start: d(11, 1), end: d(11, 30), progress: 0.7, owner: 'Phạm Minh Đức' },
  { id: 'b2', group: 'RR-1026 · Gián đoạn core banking', name: 'Nâng cấp hạ tầng lưu trữ', start: d(12, 1), end: new Date(2027, 0, 20), progress: 0.15, owner: 'Vũ Thu Hà', dependsOn: ['b1'] },
]
export function GanttDemo() {
  return (
    <DocExample id="gantt-demo" title="Kế hoạch khắc phục" desc="Việc quá hạn mà chưa xong tô đỏ (hôm nay cố định 15/12/2026 cho ví dụ)." padded={false} code={'<BongGantt tasks={tasks} today={new Date()} onTaskClick={open} />'}>
      <div className="p-4">
        <BongGantt tasks={TASKS} today={new Date(2026, 11, 15)} onTaskClick={(t) => toast.info(t.name)} />
      </div>
    </DocExample>
  )
}

interface Card extends KanbanItem { owner: string; score: number }
export function KanbanDemo() {
  const [items, setItems] = useState<Card[]>(() =>
    RISKS.slice(0, 11).map((r, i) => ({ id: r.id, title: r.title, owner: r.owner, score: riskScore(1 + ((i * 7 + 3) % 5), 1 + ((i * 11 + 1) % 5)), column: ['new', 'assess', 'mitigate', 'mitigate', 'review', 'closed'][i % 6] })),
  )
  return (
    <DocExample id="kanban-demo" title="Rủi ro theo trạng thái xử lý" desc="Kéo thả, hoặc Tab tới thẻ → Space nhấc → ← → ↑ ↓ → Space thả. Cột “Đang xử lý” giới hạn 3 thẻ." bg="canvas" padded={false} code={'<BongKanban columns={columns} items={items} onMove={(id, col, i) => setItems(moveKanbanItem(items, id, col, i))} />'}>
      <div className="p-4">
        <BongKanban
          columns={[
            { key: 'new', title: 'Mới ghi nhận' },
            { key: 'assess', title: 'Đánh giá' },
            { key: 'mitigate', title: 'Đang xử lý', limit: 3 },
            { key: 'review', title: 'Chờ duyệt' },
            { key: 'closed', title: 'Đã đóng' },
          ]}
          items={items}
          onMove={(id, col, idx) => setItems((x) => moveKanbanItem(x, id, col, idx))}
          renderCard={(c) => (
            <div className="flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <span className="min-w-0 flex-1 leading-5 font-semibold">{c.title}</span>
                <span className="grid h-5 min-w-7 place-items-center rounded text-200 font-semibold tabular-nums" style={riskStyle(c.score)}>{c.score}</span>
              </div>
              <div className="flex items-center gap-2 text-200 text-fg-3">
                <BongAvatar name={c.owner} size={20} /> {c.owner}
                <span className="flex-1" />
                <BongBadge appearance="outline" size="small">{c.id}</BongBadge>
              </div>
            </div>
          )}
        />
      </div>
    </DocExample>
  )
}
