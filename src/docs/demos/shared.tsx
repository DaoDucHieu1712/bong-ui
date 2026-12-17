import type { ReactNode } from 'react'
import { cx, type SelectOption, type TreeNode, type UploadHandler } from '../../bong-ui'

/** Tiện ích bố cục dùng trong ví dụ */
export const L = {
  row: 'flex flex-wrap items-center gap-x-3 gap-y-2',
  col: 'flex flex-col gap-3',
  grid: 'grid grid-cols-2 items-start gap-x-6 gap-y-4',
  grid3: 'grid grid-cols-3 gap-4',
  muted: 'm-0 text-fg-3',
}
export const ValueBox = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1 self-start rounded-lg border border-stroke-3 bg-surface-2 p-3 text-200">
    <span className="text-fg-3">{label}</span>
    <code className="font-mono text-200 break-all text-fg">{children}</code>
  </div>
)
export const DoDont = ({ dos, donts, className }: { dos: ReactNode[]; donts: ReactNode[]; className?: string }) => (
  <div className={cx('grid grid-cols-2 gap-4', className)}>
    {[
      { list: dos, title: 'Nên', icon: 'success', c: 'border-t-success text-success' },
      { list: donts, title: 'Không nên', icon: 'error', c: 'border-t-danger text-danger' },
    ].map((b) => (
      <div key={b.title} className={cx('rounded-lg border-t-4 bg-surface px-5 py-4 shadow-2', b.c.split(' ')[0])}>
        <div className={cx('flex items-center gap-1.5 font-semibold', b.c.split(' ')[1])}>{b.title}</div>
        <ul className="mt-2 mb-0 flex list-disc flex-col gap-1.5 ps-4.5 text-fg">{b.list.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
    ))}
  </div>
)

// ───────── dữ liệu mẫu ─────────
export const deptOptions: SelectOption[] = [
  { label: 'Khối Tín dụng', value: 'credit', group: 'Kinh doanh' },
  { label: 'Khối Ngân hàng bán lẻ', value: 'retail', group: 'Kinh doanh' },
  { label: 'Khối Vận hành', value: 'ops', group: 'Hỗ trợ' },
  { label: 'Khối Công nghệ', value: 'it', group: 'Hỗ trợ' },
  { label: 'Pháp chế & Tuân thủ', value: 'legal', group: 'Hỗ trợ', description: 'Kiểm soát tuân thủ' },
  { label: 'Kiểm toán nội bộ', value: 'audit', group: 'Kiểm soát', disabled: true },
]
export const ORG_SELECT: SelectOption[] = [
  { label: 'Khối Tín dụng', value: 'credit', icon: 'folder', children: [
    { label: 'Phòng Tín dụng SME', value: 'c-sme' },
    { label: 'Phòng Tín dụng Doanh nghiệp lớn', value: 'c-corp' },
    { label: 'Phòng Thẩm định', value: 'c-appr' },
  ] },
  { label: 'Khối Ngân hàng bán lẻ', value: 'retail', icon: 'folder', children: [
    { label: 'Phòng Thẻ', value: 'r-card' },
    { label: 'Phòng Ngân hàng số', value: 'r-digital' },
  ] },
  { label: 'Khối Hỗ trợ', value: 'support', icon: 'folder', children: [
    { label: 'Phòng Vận hành', value: 's-ops' },
    { label: 'Phòng Công nghệ', value: 's-it', children: [
      { label: 'Tổ Hạ tầng', value: 's-it-infra' },
      { label: 'Tổ Phát triển ứng dụng', value: 's-it-dev' },
      { label: 'Tổ An ninh thông tin', value: 's-it-sec' },
    ] },
    { label: 'Phòng Pháp chế & Tuân thủ', value: 's-legal', disabled: true },
  ] },
]
export const people: SelectOption[] = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Hoàng Cường', 'Phạm Minh Đức', 'Vũ Thu Hà', 'Đỗ Quang Huy'].map((n) => ({ label: n, value: n, icon: 'person' }))
export const levelOptions = [
  { label: 'Thấp', value: 'low' },
  { label: 'Trung bình', value: 'medium' },
  { label: 'Cao', value: 'high' },
  { label: 'Nghiêm trọng', value: 'critical', description: 'Báo cáo HĐQT trong 24h' },
]
export const orgTree: TreeNode[] = [
  { key: 'hq', label: 'Hội sở chính', icon: 'home', children: [
    { key: 'biz', label: 'Khối Kinh doanh', icon: 'folder', children: [
      { key: 'credit', label: 'Khối Tín dụng', icon: 'folder', children: [
        { key: 'credit-sme', label: 'Phòng Tín dụng SME', meta: 24 },
        { key: 'credit-corp', label: 'Phòng Tín dụng Doanh nghiệp lớn', meta: 18 },
        { key: 'credit-appr', label: 'Phòng Thẩm định', meta: 12 },
      ] },
      { key: 'retail', label: 'Khối Ngân hàng bán lẻ', icon: 'folder', children: [
        { key: 'retail-card', label: 'Phòng Thẻ', meta: 31 },
        { key: 'retail-digital', label: 'Phòng Ngân hàng số', meta: 27 },
      ] },
    ] },
    { key: 'support', label: 'Khối Hỗ trợ', icon: 'folder', children: [
      { key: 'ops', label: 'Phòng Vận hành', meta: 40 },
      { key: 'it', label: 'Phòng Công nghệ', meta: 55 },
      { key: 'legal', label: 'Phòng Pháp chế & Tuân thủ', meta: 9 },
      { key: 'hr', label: 'Phòng Nhân sự', meta: 11, disabled: true },
    ] },
  ] },
  { key: 'branches', label: 'Hệ thống chi nhánh', icon: 'folder', children: [
    { key: 'hn', label: 'Chi nhánh Hà Nội', meta: 120 },
    { key: 'hcm', label: 'Chi nhánh TP. Hồ Chí Minh', meta: 140 },
    { key: 'dn', label: 'Chi nhánh Đà Nẵng', meta: 48 },
  ] },
]
export interface Risk { id: string; title: string; dept: string; owner: string; level: 'low' | 'medium' | 'high' | 'critical'; score: number; loss: number; due: Date; status: 'open' | 'mitigating' | 'closed' }
const titles = ['Phê duyệt tín dụng vượt hạn mức', 'Rò rỉ dữ liệu khách hàng', 'Gián đoạn hệ thống core banking', 'Sai sót đối chiếu cuối ngày', 'Gian lận thẻ trực tuyến', 'Vi phạm quy định AML', 'Nhà cung cấp IT chậm SLA', 'Thiếu hồ sơ tài sản bảo đảm', 'Rủi ro tỷ giá danh mục ngoại tệ', 'Quyền truy cập chưa thu hồi', 'Sai lệch báo cáo thanh khoản', 'Hợp đồng hết hiệu lực chưa gia hạn']
export const LV = ['low', 'medium', 'high', 'critical'] as const
const ST = ['open', 'mitigating', 'closed'] as const
export const RISKS: Risk[] = Array.from({ length: 57 }, (_, i) => ({
  id: `RR-${1024 + i}`, title: titles[i % titles.length], dept: deptOptions[i % 5].label, owner: people[(i * 7) % people.length].label,
  level: LV[(i * 3) % 4], score: ((i * 37) % 25) + 1, loss: ((i * 7919) % 5000) * 1_000_000, due: new Date(2026, (i * 5) % 12, ((i * 11) % 27) + 1), status: ST[(i * 2) % 3],
}))
export const levelBadge = { low: { color: 'success', text: 'Thấp' }, medium: { color: 'warning', text: 'Trung bình' }, high: { color: 'severe', text: 'Cao' }, critical: { color: 'danger', text: 'Nghiêm trọng' } } as const
export const statusText = { open: 'Mới', mitigating: 'Đang xử lý', closed: 'Đã đóng' }
export const fakeUpload: UploadHandler = (file, onProgress) =>
  new Promise((resolve, reject) => {
    let p = 0
    const tm = setInterval(() => {
      p += 0.08 + Math.random() * 0.12
      onProgress(Math.min(p, 1))
      if (p >= 1) {
        clearInterval(tm)
        if (/loi|error/i.test(file.name)) reject(new Error('Máy chủ từ chối tệp'))
        else resolve()
      }
    }, 180)
  })
