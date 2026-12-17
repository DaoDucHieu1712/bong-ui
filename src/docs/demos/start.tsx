import { useEffect, useState } from 'react'
import { BongBadge, BongButton, BongCard, BongCheckbox, BongIcon, BongInput, BongMessageBar, BongSwitch, BongTag, ICONS, toast } from '../../bong-ui'
import { DocExample } from '../DocExample'
import { GROUPS, PAGES } from '../meta'
import { DoDont, L } from './shared'

async function copyText(text: string, label = text) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Đã sao chép', label)
  } catch {
    toast.info(label)
  }
}
const INSTALL = `// main.tsx
import './app.css'                 // @import 'tailwindcss'; @import './bong-ui/styles/tailwind.css';
import { BongToaster } from '@/bong-ui'

createRoot(root).render(
  <>
    <App />
    <BongToaster />                 {/* đặt 1 lần */}
  </>,
)

// index.html
<body class="bong-app">`

export function Intro({ go }: { go: (k: string) => void }) {
  const n = PAGES.filter((p) => p.component).length
  const kpi = 'text-700 font-semibold'
  return (
    <>
      <div className="grid grid-cols-3 gap-4">
        <BongCard size="large"><div className={kpi}>{n}</div><div className="text-fg-3">Component & tiện ích</div></BongCard>
        <BongCard size="large"><div className={kpi}>{Object.keys(ICONS).length}</div><div className="text-fg-3">Icon Fluent</div></BongCard>
        <BongCard size="large"><div className={kpi}>React 19</div><div className="text-fg-3">+ Tailwind CSS v4, không thư viện UI ngoài</div></BongCard>
      </div>
      <DocExample title="Cài đặt" desc="Copy thư mục bong-ui vào src/, import CSS một lần và đặt BongToaster." code={INSTALL}>
        <BongMessageBar intent="info" title="Mẹo">Mọi component là named export: <code>{"import { BongButton, toast } from '@/bong-ui'"}</code></BongMessageBar>
      </DocExample>
      <h2 className="m-0 -mb-3 mt-1 text-500 font-semibold">Danh mục</h2>
      <div className="grid grid-cols-2 gap-4">
        {GROUPS.filter((x) => x.key !== 'start').map((g) => (
          <BongCard key={g.key} title={g.title} subtitle={g.desc} interactive onClick={() => go(PAGES.find((p) => p.group === g.key)!.key)}>
            <div className="flex flex-wrap gap-1">
              {PAGES.filter((x) => x.group === g.key).map((p) => <BongTag key={p.key} size="extra-small" appearance="outline">{p.title}</BongTag>)}
            </div>
          </BongCard>
        ))}
      </div>
    </>
  )
}

const PRINCIPLES = [
  { icon: 'eye', t: 'Rõ ràng trước, đẹp sau', d: 'Mỗi màn hình có một mục tiêu chính. Thông tin quan trọng nhất ở trên cùng bên trái, hành động chính dùng nút Primary duy nhất.' },
  { icon: 'copy', t: 'Nhất quán', d: 'Cùng một việc thì cùng một component, cùng vị trí, cùng câu chữ. Không tự chế control mới nếu đã có trong bộ này.' },
  { icon: 'data-bar', t: 'Dữ liệu là trung tâm', d: 'Số canh phải, phân tách hàng nghìn, đơn vị rõ ràng. Mật độ bảng vừa phải (small) cho báo cáo, medium cho danh sách thao tác.' },
  { icon: 'person', t: 'Ai cũng dùng được', d: 'Thao tác được hoàn toàn bằng bàn phím, độ tương phản đạt WCAG AA, không dùng màu làm tín hiệu duy nhất.' },
  { icon: 'shield-error', t: 'Ngăn lỗi hơn báo lỗi', d: 'Giới hạn min/max, định dạng sẵn, xác nhận trước hành động phá huỷ, cho phép hoàn tác khi có thể.' },
  { icon: 'clock', t: 'Phản hồi tức thì', d: 'Mọi thao tác > 300ms phải có trạng thái đang xử lý; kết quả báo bằng Toast, lỗi cố định bằng MessageBar.' },
]
export function Principles() {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        {PRINCIPLES.map((p) => (
          <BongCard key={p.t} size="large" media={<span className="grid size-9 place-items-center rounded-lg bg-brand-subtle text-brand"><BongIcon name={p.icon} size={20} /></span>} header={<div className="bong-text-subtitle-2">{p.t}</div>}>
            <p className={L.muted}>{p.d}</p>
          </BongCard>
        ))}
      </div>
      <h2 className="m-0 -mb-3 mt-1 text-500 font-semibold">Câu chữ giao diện (UX writing)</h2>
      <DoDont
        dos={[
          <>Nút là động từ cụ thể: <b>Lưu rủi ro</b>, <b>Gửi phê duyệt</b></>,
          'Viết hoa chữ cái đầu câu, không viết hoa mọi từ',
          <>Ngày <b>dd/MM/yyyy</b>, tiền <b>1.250.000 ₫</b>, phần trăm <b>35%</b></>,
          'Thông báo lỗi nói cách sửa: “Nhập email dạng ten@cong-ty.vn”',
        ]}
        donts={['Nút “OK”, “Có / Không” trong hộp thoại xác nhận', 'VIẾT HOA TOÀN BỘ để nhấn mạnh', 'Trộn định dạng 2026-12-11 và 11/12/2026 trong cùng hệ thống', 'Lỗi kỹ thuật “Error 500: NullReference…” hiển thị cho người dùng']}
      />
    </>
  )
}

const COLOR_GROUPS = [
  { title: 'Thương hiệu', tokens: ['brand', 'brand-hover', 'brand-pressed', 'brand-subtle', 'brand-subtle-2'] },
  { title: 'Chữ (foreground)', tokens: ['fg', 'fg-2', 'fg-3', 'fg-4', 'fg-disabled'] },
  { title: 'Nền (background)', tokens: ['bg', 'bg-2', 'bg-3', 'bg-4', 'bg-pressed', 'bg-canvas'] },
  { title: 'Viền (stroke)', tokens: ['stroke', 'stroke-hover', 'stroke-2', 'stroke-3', 'stroke-accessible'] },
  { title: 'Trạng thái', tokens: ['danger', 'danger-bg', 'success', 'success-bg', 'warning', 'warning-bg', 'severe'] },
]
const THEME = `:root {
  --bong-brand: #6b46c1;
  --bong-brand-hover: #5b3aa8;
  --bong-brand-pressed: #4c2f8f;
  --bong-brand-subtle: #f1effa;
  --bong-brand-subtle-2: #e2dcf6;
  --bong-brand-fg: #6b46c1;
}`
export function Colors() {
  const [vals, setVals] = useState<Record<string, string>>({})
  useEffect(() => {
    const cs = getComputedStyle(document.documentElement)
    setVals(Object.fromEntries(COLOR_GROUPS.flatMap((g) => g.tokens).map((t) => [t, cs.getPropertyValue(`--bong-${t}`).trim()])))
  }, [])
  return (
    <>
      {COLOR_GROUPS.map((g) => (
        <DocExample key={g.title} title={g.title}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
            {g.tokens.map((t) => (
              <button key={t} type="button" onClick={() => copyText(`var(--bong-${t})`)} className="flex cursor-pointer flex-col gap-0.5 overflow-hidden rounded-lg border border-stroke-2 bg-surface pb-2 text-start [font:inherit] hover:shadow-4">
                <span className="mb-1.5 h-14 border-b border-stroke-3" style={{ background: `var(--bong-${t})` }} />
                <span className="px-2.5 font-mono text-200 text-fg">--bong-{t}</span>
                <span className="px-2.5 text-200 text-fg-3 uppercase">{vals[t]}</span>
              </button>
            ))}
          </div>
        </DocExample>
      ))}
      <DocExample title="Đổi màu thương hiệu" desc="Override trong :root hoặc một class bao ngoài — toàn bộ component đổi theo (cả class Tailwind như bg-brand)." code={THEME}>
        <div className={L.row} style={{ '--bong-brand': '#6b46c1', '--bong-brand-hover': '#5b3aa8', '--bong-brand-pressed': '#4c2f8f', '--bong-brand-subtle': '#f1effa', '--bong-brand-subtle-2': '#e2dcf6', '--bong-brand-fg': '#6b46c1' } as React.CSSProperties}>
          <BongButton appearance="primary" icon="add">Primary</BongButton>
          <BongSwitch checked label="Switch" />
          <BongCheckbox checked label="Checkbox" />
          <BongBadge>Badge</BongBadge>
        </div>
      </DocExample>
    </>
  )
}

const TYPE_RAMP = [
  { cls: 'bong-text-title-2', tw: 'text-700 font-semibold', name: 'Title 2', spec: '28 / 36 · Semibold', use: 'Tiêu đề trang' },
  { cls: 'bong-text-title-3', tw: 'text-600 font-semibold', name: 'Title 3', spec: '24 / 32 · Semibold', use: 'Tiêu đề khu vực lớn' },
  { cls: 'bong-text-subtitle-1', tw: 'text-500 font-semibold', name: 'Subtitle 1', spec: '20 / 28 · Semibold', use: 'Tiêu đề Dialog, Drawer' },
  { cls: 'bong-text-subtitle-2', tw: 'text-400 font-semibold', name: 'Subtitle 2', spec: '16 / 22 · Semibold', use: 'Tiêu đề Card, nhóm' },
  { cls: 'bong-text-body-strong', tw: 'text-300 font-semibold', name: 'Body strong', spec: '14 / 20 · Semibold', use: 'Nhãn, nhấn mạnh' },
  { cls: 'bong-text-body', tw: 'text-300', name: 'Body', spec: '14 / 20 · Regular', use: 'Nội dung chính (mặc định)' },
  { cls: 'bong-text-caption', tw: 'text-200 text-fg-3', name: 'Caption', spec: '12 / 16 · Regular', use: 'Gợi ý, chú thích, metadata' },
]
export function Typography() {
  return (
    <>
      <DocExample title="Thang chữ" desc="Font: Segoe UI (Windows) → -apple-system → Roboto. Cỡ chữ cơ sở 14px. Dùng class Tailwind (cột trái) hoặc class tiện ích.">
        {TYPE_RAMP.map((t) => (
          <div key={t.cls} className="flex flex-col gap-1 border-b border-stroke-3 py-3 last:border-b-0">
            <div className={t.tw}>{t.name} — Quản trị rủi ro</div>
            <div className="flex gap-4 text-200 text-fg-3"><code className="text-brand-fg">{t.tw}</code><code>.{t.cls}</code><span>{t.spec}</span><span>{t.use}</span></div>
          </div>
        ))}
      </DocExample>
      <DocExample title="Liên kết" code={'<a className="bong-link">Xem chi tiết</a>'}>
        <p className="m-0">Đọc <a className="bong-link" href="#" onClick={(e) => e.preventDefault()}>quy trình quản trị rủi ro</a> trước khi đánh giá.</p>
      </DocExample>
    </>
  )
}

export function Icons() {
  const [q, setQ] = useState('')
  const names = Object.keys(ICONS).filter((n) => n.includes(q.trim().toLowerCase()))
  return (
    <>
      <DocExample title="Thư viện icon" desc={`${names.length} icon — bấm để sao chép`}>
        <BongInput value={q} onChange={setQ} icon="search" placeholder="Tìm icon…" clearable className="max-w-80" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-1">
          {names.map((n) => (
            <button key={n} type="button" onClick={() => copyText(`<BongIcon name="${n}" />`, n)} className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-0 bg-transparent px-1 pt-4 pb-2.5 font-sans text-[11px] text-fg-2 hover:bg-hover hover:text-brand-fg">
              <BongIcon name={n} size={24} />
              <span>{n}</span>
            </button>
          ))}
        </div>
      </DocExample>
      <DocExample title="Kích thước" code={'<BongIcon name="calendar" size={16} />'}>
        <div className={L.row}>{[16, 20, 24, 32].map((s) => <BongIcon key={s} name="calendar" size={s} />)}</div>
      </DocExample>
    </>
  )
}

const SHADOW_USE: Record<string, string> = { '2': 'Card phẳng, item chọn', '4': 'Card', '8': 'Tooltip, Toast', '16': 'Menu, Select, Popover', '28': 'Panel nổi', '64': 'Dialog, Drawer' }
const RADII = [
  { t: 'radius-sm', tw: 'rounded-sm', v: '2px', use: 'Checkbox' },
  { t: 'radius', tw: 'rounded', v: '4px', use: 'Button, Input, Tag' },
  { t: 'radius-lg', tw: 'rounded-lg', v: '8px', use: 'Card, Menu, Dialog' },
  { t: 'radius-xl', tw: 'rounded-xl', v: '12px', use: 'Bề mặt lớn' },
  { t: 'radius-circle', tw: 'rounded-full', v: '9999px', use: 'Avatar, Badge, Switch' },
]
export function Elevation() {
  return (
    <>
      <DocExample title="Đổ bóng" desc="Class shadow-{n} (biến --bong-shadow-{n}): số càng lớn, lớp càng cao." bg="canvas">
        <div className="grid grid-cols-3 gap-6">
          {Object.keys(SHADOW_USE).map((s) => (
            <div key={s} className="flex flex-col gap-1 rounded-lg bg-surface p-5 text-[13px]" style={{ boxShadow: `var(--bong-shadow-${s})` }}>
              <b>shadow-{s}</b>
              <span className="text-200 text-fg-3">{SHADOW_USE[s]}</span>
            </div>
          ))}
        </div>
      </DocExample>
      <DocExample title="Bo góc">
        <div className="grid grid-cols-3 gap-6">
          {RADII.map((r) => (
            <div key={r.t} className="flex flex-col gap-1 border-2 border-brand bg-brand-subtle p-5 text-[13px]" style={{ borderRadius: `var(--bong-${r.t})` }}>
              <b>{r.tw}</b>
              <span className="text-200 text-fg-3">{r.v} · {r.use}</span>
            </div>
          ))}
        </div>
      </DocExample>
    </>
  )
}
