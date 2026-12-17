import { useMemo, useState } from 'react'
import {
  BongButton, BongCommandPalette, BongEmptyState, BongField, BongFilePreview, BongInline, BongInput, BongNotificationCenter, BongPeoplePicker, BongPopover,
  BongRichText, BongSplitButton, BongStack, BongToggleButton, htmlToText, toast, type Command, type NotificationItem, type Person, type PreviewFile,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { ValueBox } from './shared'

const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((res, rej) => { const t = setTimeout(res, ms); signal?.addEventListener('abort', () => (clearTimeout(t), rej(new DOMException('Aborted', 'AbortError')))) })

// ═══════════════ Split / Toggle
export function SplitButtonDemo() {
  return (
    <DocExample id="split-demo" title="Lưu ▾ · Xuất báo cáo ▾" code={'<BongSplitButton appearance="primary" onClick={save} items={[{ key: "close", label: "Lưu & đóng" }, …]} onSelect={(k) => …}>Lưu</BongSplitButton>'}>
      <BongInline gap="m">
        <BongSplitButton appearance="primary" icon="save" onClick={() => toast.success('Đã lưu')} onSelect={(k, it) => toast.info(it.label ?? k)} items={[{ key: 'close', label: 'Lưu & đóng' }, { key: 'copy', label: 'Lưu bản sao', icon: 'copy' }, { key: 'd', divider: true }, { key: 'draft', label: 'Lưu nháp' }]}>Lưu</BongSplitButton>
        <BongSplitButton icon="download" onClick={() => toast.info('Xuất Excel')} onSelect={(k) => toast.info(`Xuất ${k.toUpperCase()}`)} items={[{ key: 'pdf', label: 'PDF' }, { key: 'csv', label: 'CSV' }]}>Xuất Excel</BongSplitButton>
      </BongInline>
    </DocExample>
  )
}
export function ToggleButtonDemo() {
  const [pin, setPin] = useState(false)
  const [star, setStar] = useState(true)
  const [bold, setBold] = useState(false)
  return (
    <DocExample id="toggle-demo" title="Ghim · theo dõi · chế độ" desc="Trình đọc màn hình đọc “đã nhấn / chưa nhấn” qua aria-pressed." code={'<BongToggleButton pressed={pinned} onPressedChange={setPinned} icon="pin">Ghim</BongToggleButton>'}>
      <BongInline gap="m">
        <BongToggleButton pressed={pin} onPressedChange={setPin} icon="pin">{pin ? 'Đã ghim' : 'Ghim'}</BongToggleButton>
        <BongToggleButton pressed={star} onPressedChange={setStar} icon="star">Theo dõi</BongToggleButton>
        <BongToggleButton pressed={bold} onPressedChange={setBold} appearance="subtle" icon="eye" aria-label="Hiện cột ẩn" />
      </BongInline>
    </DocExample>
  )
}

// ═══════════════ Popover
export function PopoverDemo() {
  const [limit, setLimit] = useState('500.000.000')
  return (
    <DocExample id="popover-demo" title="Sửa nhanh hạn mức · thông tin chi tiết" desc="Esc hoặc bấm ra ngoài để đóng; focus quay về nút." code={'<BongPopover title="Sửa hạn mức" trigger={<BongButton>Sửa</BongButton>}>\n  {(close) => <form onSubmit={() => (save(), close())}>…</form>}\n</BongPopover>'}>
      <BongInline gap="m">
        <BongPopover title="Sửa hạn mức" trigger={<BongButton icon="edit">Hạn mức: {limit} ₫</BongButton>}>
          {(close) => (
            <form className="flex flex-col gap-3" onSubmit={(e) => (e.preventDefault(), toast.success('Đã cập nhật hạn mức'), close())}>
              <BongField label="Hạn mức mới"><BongInput value={limit} onChange={setLimit} /></BongField>
              <BongInline gap="s"><BongButton type="submit" appearance="primary" size="small">Lưu</BongButton><BongButton size="small" onClick={close}>Huỷ</BongButton></BongInline>
            </form>
          )}
        </BongPopover>
        <BongPopover arrow trapFocus={false} width={280} trigger={<BongButton appearance="subtle" icon="info">RR-1024</BongButton>}>
          <div className="flex flex-col gap-1">
            <strong>Tín dụng vượt hạn mức</strong>
            <span className="text-fg-3">Khối Tín dụng · Nguyễn Văn An</span>
            <span>Điểm 16 — Nghiêm trọng. Hạn xử lý 31/12/2026.</span>
          </div>
        </BongPopover>
      </BongInline>
    </DocExample>
  )
}

// ═══════════════ Command palette
export function CommandPaletteDemo() {
  const [open, setOpen] = useState(false)
  const cmds: Command[] = useMemo(() => [
    { id: 'go-dash', label: 'Tổng quan rủi ro', group: 'Đi tới', icon: 'home', run: () => toast.info('→ Tổng quan') },
    { id: 'go-reg', label: 'Sổ đăng ký rủi ro', group: 'Đi tới', icon: 'layout-grid', keywords: 'register danh sach', run: () => toast.info('→ Sổ đăng ký') },
    { id: 'go-kri', label: 'Chỉ số rủi ro chính (KRI)', group: 'Đi tới', icon: 'data-bar', run: () => toast.info('→ KRI') },
    { id: 'go-loss', label: 'Dữ liệu tổn thất', group: 'Đi tới', icon: 'document', run: () => toast.info('→ Tổn thất') },
    { id: 'new-risk', label: 'Tạo rủi ro mới', group: 'Hành động', icon: 'add', shortcut: 'N', run: () => toast.success('Mở form tạo rủi ro') },
    { id: 'export', label: 'Xuất báo cáo tháng', group: 'Hành động', icon: 'download', run: () => toast.info('Đang xuất…') },
    { id: 'theme', label: 'Đổi giao diện sáng / tối', group: 'Cài đặt', icon: 'palette', keywords: 'dark mode theme', run: () => toast.info('Dùng nút ⚙ ở góc trên') },
    { id: 'lang', label: 'Đổi ngôn ngữ', group: 'Cài đặt', icon: 'settings', keywords: 'language english', run: () => toast.info('Dùng nút ⚙ ở góc trên') },
  ], [])
  return (
    <DocExample id="cmdk-demo" title="Ctrl + K ở bất kỳ đâu trên trang này" desc="Thử gõ “so dang”, “xuat”, “dark”. Lệnh vừa dùng hiện ở nhóm “Gần đây”. Gõ “RR-” để thấy kết quả tìm hồ sơ bổ sung." code={'<BongCommandPalette\n  commands={commands}\n  recentKey="app-cmdk-recent"\n  extra={(q) => /^rr-/i.test(q) ? searchRisks(q) : []}\n/>'}>
      <BongButton icon="search" onClick={() => setOpen(true)}>Mở bảng lệnh <kbd className="ms-2 rounded border border-stroke-2 px-1 text-200 text-fg-3">Ctrl K</kbd></BongButton>
      <BongCommandPalette
        commands={cmds}
        open={open}
        onOpenChange={setOpen}
        recentKey="bong-docs-cmdk"
        extra={(q) => (/^rr-?\d*/i.test(q.trim()) ? ['1024', '1025', '1026'].filter((n) => n.startsWith(q.replace(/\D/g, ''))).map((n) => ({ id: 'rr' + n, label: `RR-${n}`, group: 'Hồ sơ', icon: 'shield-error', description: 'Mở hồ sơ rủi ro', run: () => toast.info(`Mở RR-${n}`) })) : [])}
      />
    </DocExample>
  )
}

// ═══════════════ People picker
const STAFF: Person[] = [
  { id: 'u1', name: 'Nguyễn Văn An', email: 'an.nv@bank.vn', title: 'Trưởng phòng Tín dụng', presence: 'available' },
  { id: 'u2', name: 'Trần Thị Bình', email: 'binh.tt@bank.vn', title: 'Chuyên viên QLRR', presence: 'busy' },
  { id: 'u3', name: 'Lê Hoàng Cường', email: 'cuong.lh@bank.vn', title: 'Kỹ sư hệ thống', presence: 'away' },
  { id: 'u4', name: 'Phạm Minh Đức', email: 'duc.pm@bank.vn', title: 'Kiểm toán viên', presence: 'offline' },
  { id: 'u5', name: 'Vũ Thu Hà', email: 'ha.vt@bank.vn', title: 'Chuyên viên pháp chế', presence: 'available' },
  { id: 'u6', name: 'Đỗ Quang Huy', email: 'huy.dq@bank.vn', title: 'Giám đốc khối Vận hành', presence: 'busy' },
]
export function PeoplePickerDemo() {
  const [a, setA] = useState<Person[]>([STAFF[1]])
  const [b, setB] = useState<Person[]>([])
  return (
    <DocExample id="people-demo" title="Người xử lý (nhiều) · người phê duyệt (1, tìm trên server)" desc="Gõ “cuong” hoặc phần email. Backspace khi ô trống để bỏ người cuối." code={'<BongPeoplePicker value={owners} onChange={setOwners} search={staff} max={3} />\n<BongPeoplePicker multiple={false} search={(q, signal) => api.users(q, signal)} … />'}>
      <BongStack gap="m" className="max-w-120">
        <BongField label="Người xử lý" hint="Tối đa 3 người"><BongPeoplePicker value={a} onChange={setA} search={STAFF} max={3} /></BongField>
        <BongField label="Người phê duyệt"><BongPeoplePicker multiple={false} value={b} onChange={setB} search={async (q, signal) => (await wait(400, signal), STAFF.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) || p.email!.includes(q)))} suggestions={STAFF.slice(4)} /></BongField>
        <ValueBox label="value">{JSON.stringify([...a, ...b].map((p) => p.id))}</ValueBox>
      </BongStack>
    </DocExample>
  )
}

// ═══════════════ Empty state
export function EmptyStateDemo() {
  return (
    <>
      <DocExample id="empty-demo" title="4 tình huống" code={'<BongEmptyState variant="search" title="Không có kết quả" description="…" actions={<BongButton>Xoá bộ lọc</BongButton>} />'}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          <div className="rounded-lg border border-stroke-2"><BongEmptyState size="small" title="Chưa có rủi ro nào" description="Bắt đầu bằng cách ghi nhận rủi ro đầu tiên." actions={<BongButton size="small" appearance="primary" icon="add">Tạo rủi ro</BongButton>} /></div>
          <div className="rounded-lg border border-stroke-2"><BongEmptyState size="small" variant="search" title="Không có kết quả" description="Không có rủi ro khớp “core banking” trong Q4." actions={<BongButton size="small">Xoá bộ lọc</BongButton>} /></div>
          <div className="rounded-lg border border-stroke-2"><BongEmptyState size="small" variant="error" title="Không tải được dữ liệu" description="Máy chủ không phản hồi (mã 503)." actions={<BongButton size="small" icon="refresh">Thử lại</BongButton>} /></div>
          <div className="rounded-lg border border-stroke-2"><BongEmptyState size="small" variant="permission" title="Không có quyền xem" description="Liên hệ quản trị để được cấp quyền báo cáo tổn thất." /></div>
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ Notification center
const NOW = new Date(2026, 11, 15, 15, 30)
export function NotificationDemo() {
  const [items, setItems] = useState<NotificationItem[]>([
    { id: 'n1', title: 'Trần Thị Bình nhắc bạn trong RR-1024', body: '“…nhờ anh xác nhận số liệu kiểm toán Q3.”', at: new Date(NOW.getTime() - 5 * 60000), intent: 'info' },
    { id: 'n2', title: 'KRI “Tỷ lệ nợ xấu SME” vượt ngưỡng đỏ', body: '3,6% (ngưỡng 3,5%)', at: new Date(NOW.getTime() - 50 * 60000), intent: 'error' },
    { id: 'n3', title: 'Kế hoạch RR-1026 sắp đến hạn', body: 'Còn 2 ngày: Kiểm thử DR site', at: new Date(NOW.getTime() - 4 * 3600000), intent: 'warning' },
    { id: 'n4', title: 'Báo cáo tháng 11 đã được phê duyệt', at: new Date(NOW.getTime() - 26 * 3600000), intent: 'success', read: true },
  ])
  return (
    <DocExample id="notif-demo" title="Chuông thông báo trên thanh đầu trang" desc="Bấm chuông. Chấm xanh = chưa đọc (bấm để đánh dấu đã đọc)." code={'<BongNotificationCenter items={items} onMarkRead={(ids) => api.markRead(ids)} onOpenItem={(n) => navigate(n.link)} />'}>
      <div className="flex h-12 items-center gap-2 rounded-md bg-brand px-3 text-fg-on-brand">
        <strong className="flex-1">Quản trị rủi ro</strong>
        <BongNotificationCenter items={items} now={NOW} onMarkRead={(ids) => setItems((l) => l.map((i) => (ids.includes(i.id) ? { ...i, read: true } : i)))} onOpenItem={(n) => toast.info('Mở', String(n.title))} footer={<a href="#/notification-center" className="text-brand-fg">Xem tất cả thông báo</a>} />
      </div>
    </DocExample>
  )
}

// ═══════════════ File preview
const svgImg = (title: string, hue: number) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"><rect width="960" height="600" fill="hsl(${hue} 60% 92%)"/><g fill="hsl(${hue} 55% 40%)"><rect x="80" y="380" width="80" height="140"/><rect x="200" y="300" width="80" height="220"/><rect x="320" y="220" width="80" height="300"/><rect x="440" y="330" width="80" height="190"/><rect x="560" y="160" width="80" height="360"/></g><text x="80" y="110" font-family="Segoe UI, sans-serif" font-size="44" fill="#242424">${title}</text></svg>`)
const PDF = (() => {
  // PDF 1 trang tối giản (tự sinh) để minh hoạ trình xem PDF
  const body = 'BT /F1 28 Tf 72 720 Td (Bao cao rui ro thang 11/2026) Tj 0 -40 Td /F1 16 Tf (Tong ton that: 6,1 ty dong) Tj ET'
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  let s = '%PDF-1.4\n'
  const off: number[] = []
  objs.forEach((o, i) => (off.push(s.length), (s += `${i + 1} 0 obj\n${o}\nendobj\n`)))
  const x = s.length
  s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`
  return new Blob([s], { type: 'application/pdf' })
})()
const FILES: PreviewFile[] = [
  { name: 'bieu-do-ton-that-q3.svg', src: svgImg('Tổn thất theo khối — Q3', 210), type: 'image/svg+xml', size: 48211 },
  { name: 'bao-cao-thang-11.pdf', src: PDF, size: PDF.size },
  { name: 'du-lieu-ton-that.csv', src: new Blob(['Mã,Khối,Loại,Tổn thất\nRR-1024,Tín dụng,Vượt hạn mức,2600000000\nRR-1026,Công nghệ,Gián đoạn,1200000000\nRR-1027,Vận hành,Sai sót,340000000\n'], { type: 'text/csv' }), size: 152 },
  { name: 'bien-ban-hop.docx', src: new Blob(['x']), size: 23412 },
]
export function FilePreviewDemo() {
  const [i, setI] = useState<number | null>(null)
  return (
    <DocExample id="preview-demo" title="Tệp đính kèm của hồ sơ" desc="Ảnh: +/− hoặc Ctrl + lăn chuột để phóng to, xoay 90°. ← → chuyển tệp." code={'<BongFilePreview files={attachments} index={i} onIndexChange={setI} />'}>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {FILES.map((f, k) => (
          <li key={f.name}><BongButton appearance="transparent" icon="attach" onClick={() => setI(k)}>{f.name}</BongButton></li>
        ))}
      </ul>
      <BongFilePreview files={FILES} index={i} onIndexChange={setI} />
    </DocExample>
  )
}

// ═══════════════ Rich text
export function RichTextDemo() {
  const [html, setHtml] = useState('<p>Ngày 12/11 phát hiện <strong>3 khoản vay</strong> vượt hạn mức phê duyệt tại chi nhánh Hà Nội.</p><ul><li>Tổng dư nợ: 2,6 tỷ</li><li>Đã tạm dừng giải ngân</li></ul>')
  return (
    <DocExample id="richtext-demo" title="Mô tả sự kiện rủi ro" desc="Thử dán nội dung từ Word / trang web có <script> hoặc style — chỉ giữ định dạng an toàn. Ctrl+B / I / U, Ctrl+K chèn liên kết." code={'<BongRichText value={html} onChange={setHtml} maxLength={2000} />\n// hiển thị lại: <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />'}>
      <BongField label="Mô tả chi tiết"><BongRichText value={html} onChange={setHtml} maxLength={2000} placeholder="Diễn biến, nguyên nhân, ảnh hưởng…" /></BongField>
      <ValueBox label={`HTML đã lọc · ${htmlToText(html).length} ký tự`}>{html}</ValueBox>
    </DocExample>
  )
}
