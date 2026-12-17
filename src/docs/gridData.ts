/** Dữ liệu mẫu cho các ví dụ DataGrid (quản trị rủi ro) */
import type { SelectOption } from '../bong-ui'

export const PEOPLE = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Hoàng Cường', 'Phạm Minh Đức', 'Vũ Thu Hà', 'Đỗ Quang Huy', 'Bùi Thị Lan', 'Hoàng Văn Nam']
export const PEOPLE_OPTIONS: SelectOption[] = PEOPLE.map((p) => ({ label: p, value: p, icon: 'person' }))

export const ORG_OPTIONS: SelectOption[] = [
  { label: 'Khối Tín dụng', value: 'credit', children: [
    { label: 'Phòng Tín dụng SME', value: 'c-sme' },
    { label: 'Phòng Tín dụng DN lớn', value: 'c-corp' },
    { label: 'Phòng Thẩm định', value: 'c-appr' },
  ] },
  { label: 'Khối Bán lẻ', value: 'retail', children: [
    { label: 'Phòng Thẻ', value: 'r-card' },
    { label: 'Phòng Ngân hàng số', value: 'r-digital' },
  ] },
  { label: 'Khối Hỗ trợ', value: 'support', children: [
    { label: 'Phòng Vận hành', value: 's-ops' },
    { label: 'Phòng Công nghệ', value: 's-it' },
    { label: 'Phòng Pháp chế', value: 's-legal' },
  ] },
]
export const UNIT_KEYS = ['c-sme', 'c-corp', 'c-appr', 'r-card', 'r-digital', 's-ops', 's-it', 's-legal']
export const BLOCK_OF: Record<string, string> = { 'c-sme': 'Khối Tín dụng', 'c-corp': 'Khối Tín dụng', 'c-appr': 'Khối Tín dụng', 'r-card': 'Khối Bán lẻ', 'r-digital': 'Khối Bán lẻ', 's-ops': 'Khối Hỗ trợ', 's-it': 'Khối Hỗ trợ', 's-legal': 'Khối Hỗ trợ' }

export const LEVEL_MAP = {
  low: { label: 'Thấp', color: 'success' },
  medium: { label: 'Trung bình', color: 'warning' },
  high: { label: 'Cao', color: 'severe' },
  critical: { label: 'Nghiêm trọng', color: 'danger' },
}
export const STATUS_MAP = {
  open: { label: 'Mới', color: 'var(--bong-brand)' },
  mitigating: { label: 'Đang xử lý', color: '#f7630c' },
  monitoring: { label: 'Theo dõi', color: '#8764b8' },
  closed: { label: 'Đã đóng', color: 'var(--bong-success)' },
}
export const CATEGORY = ['Tín dụng', 'Vận hành', 'Thị trường', 'Thanh khoản', 'Tuân thủ', 'CNTT', 'Gian lận']
const TITLES = [
  'Phê duyệt tín dụng vượt hạn mức', 'Rò rỉ dữ liệu khách hàng', 'Gián đoạn hệ thống core banking', 'Sai sót đối chiếu cuối ngày',
  'Gian lận thẻ trực tuyến', 'Vi phạm quy định AML', 'Nhà cung cấp IT chậm SLA', 'Thiếu hồ sơ tài sản bảo đảm',
  'Rủi ro tỷ giá danh mục ngoại tệ', 'Quyền truy cập chưa thu hồi', 'Sai lệch báo cáo thanh khoản', 'Hợp đồng hết hiệu lực chưa gia hạn',
  'Mất kết nối kênh thanh toán', 'Tập trung tín dụng ngành BĐS', 'Lỗi tính lãi sản phẩm mới', 'Thiếu nhân sự vận hành ca đêm',
]
const levels = ['low', 'medium', 'high', 'critical'] as const
const statuses = ['open', 'mitigating', 'monitoring', 'closed'] as const

/** PRNG cố định để dữ liệu lặp lại giữa các lần tải */
export function rng(seed = 7) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

export interface Risk {
  id: string
  title: string
  unit: string
  block: string
  owner: string
  category: string
  level: (typeof levels)[number]
  likelihood: number
  impact: number
  loss: number
  progress: number
  delta: number
  trend: number[]
  tags: string[]
  status: (typeof statuses)[number]
  detected: Date
  due: Date
  reviewTime: string
  kri: boolean
  approved: boolean
  monitored: boolean
  note: string
}

export function makeRisks(n: number, seed = 11): Risk[] {
  const r = rng(seed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]
  return Array.from({ length: n }, (_, i) => {
    const unit = pick(UNIT_KEYS)
    const likelihood = 1 + Math.floor(r() * 5)
    const impact = 1 + Math.floor(r() * 5)
    const s = likelihood * impact
    const detected = new Date(2026, Math.floor(r() * 11), 1 + Math.floor(r() * 27))
    return {
      id: `RR-${String(1001 + i).padStart(4, '0')}`,
      title: TITLES[i % TITLES.length],
      unit,
      block: BLOCK_OF[unit],
      owner: pick(PEOPLE),
      category: pick(CATEGORY),
      level: s >= 16 ? 'critical' : s >= 10 ? 'high' : s >= 5 ? 'medium' : 'low',
      likelihood,
      impact,
      loss: Math.round(r() * 48 + 2) * 100_000_000,
      progress: Math.round(r() * 100) / 100,
      delta: Math.round((r() - 0.5) * 10),
      trend: Array.from({ length: 8 }, () => 3 + Math.round(r() * 12)),
      tags: CATEGORY.filter(() => r() < 0.25).slice(0, 3),
      status: pick(statuses),
      detected,
      due: new Date(detected.getFullYear(), detected.getMonth() + 1 + Math.floor(r() * 3), detected.getDate()),
      reviewTime: `${String(8 + Math.floor(r() * 9)).padStart(2, '0')}:${r() < 0.5 ? '00' : '30'}`,
      kri: r() < 0.6,
      approved: r() < 0.4,
      monitored: r() < 0.7,
      note: r() < 0.3 ? 'Cần <b>báo cáo HĐQT</b> trước <mark>31/12</mark>' : '',
    }
  })
}

export interface ActionItem {
  id: string
  riskId: string
  action: string
  owner: string
  due: Date
  done: boolean
  cost: number
}
export function makeActions(riskId: string, seed: number): ActionItem[] {
  const r = rng(seed)
  const acts = ['Rà soát quy trình', 'Đào tạo lại nhân sự', 'Bổ sung kiểm soát kép', 'Nâng cấp hệ thống', 'Thuê tư vấn độc lập', 'Cập nhật chính sách']
  return Array.from({ length: 2 + Math.floor(r() * 3) }, (_, i) => ({
    id: `${riskId}-A${i + 1}`,
    riskId,
    action: acts[Math.floor(r() * acts.length)],
    owner: PEOPLE[Math.floor(r() * PEOPLE.length)],
    due: new Date(2027, Math.floor(r() * 6), 1 + Math.floor(r() * 27)),
    done: r() < 0.4,
    cost: Math.round(r() * 20 + 1) * 10_000_000,
  }))
}
