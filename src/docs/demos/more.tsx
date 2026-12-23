import { useRef, useState } from 'react'
import {
  BongBadge, BongButton, BongCalendar, BongContextMenu, BongDateTimePicker, BongDescriptions, BongDialog, BongField, BongHoverCard, BongInlineEdit,
  BongPersona, BongPersonCard, BongSegmented, BongTimeline, BongTransfer, BongCarousel, BongAnchor, BongGauge, BongSparkline, BongCodeBlock, BongCopyButton, BongLink, BongInfoTip, BongKbd, BongQRCode, BongSignaturePad, BongWatermark, BongBackTop, BongVirtualList, type QRCodeHandle, type SignaturePadHandle, type VirtualListHandle, type CalendarEvent, type PersonCardInfo, type TimelineItem,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { ValueBox } from './shared'

// ═══════════════ Calendar
/** Tuần mẫu cố định để ảnh chụp kiểm thử không đổi theo ngày chạy — bấm “Hôm nay” để về tuần hiện tại */
const WEEK = new Date(2027, 0, 4) // Thứ hai 04/01/2027
const at = (dayOffset: number, h: number, m = 0) => new Date(WEEK.getFullYear(), WEEK.getMonth(), WEEK.getDate() + dayOffset, h, m)
const SAMPLE_EVENTS: CalendarEvent[] = [
  ...[0, 1, 2, 3, 4].map((d) => ({ id: `su${d}`, title: 'Họp đứng đầu ngày', start: at(d, 9), end: at(d, 9, 15), color: 'neutral' as const })),
  { id: 'plan', title: 'Lập kế hoạch quý', start: at(0, 10), end: at(0, 11, 30), location: 'Phòng họp 3', color: 'brand' },
  { id: 'itv', title: 'Phỏng vấn ứng viên', start: at(1, 14), end: at(1, 15), location: 'Online', color: 'warning' },
  { id: 'rev', title: 'Review thiết kế', start: at(1, 14, 30), end: at(1, 15, 30), color: 'purple' },
  { id: 'lunch', title: 'Ăn trưa cả nhóm', start: at(2, 12), end: at(2, 13, 30), location: 'Tầng 1', color: 'success' },
  { id: 'ws', title: 'Workshop React 19', start: at(2, 15), end: at(2, 17), location: 'Phòng đào tạo', color: 'teal' },
  { id: 'off', title: 'Nghỉ phép', start: at(3, 0), end: at(5, 0), allDay: true, color: 'neutral' },
  { id: 'demo', title: 'Demo sản phẩm', start: at(4, 15), end: at(4, 16, 30), location: 'Phòng họp lớn', color: 'danger' },
  { id: 'run', title: 'Chạy bộ', start: at(5, 7), end: at(5, 8), color: 'teal' },
  { id: 'n1', title: 'Sinh nhật Lan', start: at(8, 0), end: at(9, 0), allDay: true, color: 'success' },
  { id: 'n2', title: 'Họp 1-1', start: at(9, 10), end: at(9, 10, 30), color: 'brand' },
  { id: 'n3', title: 'Báo cáo tháng', start: at(14, 9), end: at(14, 11), color: 'warning' },
  { id: 'n4', title: 'Đào tạo an toàn', start: at(16, 13), end: at(16, 17), color: 'purple' },
  ...[0, 1, 2].map((i) => ({ id: `x${i}`, title: ['Gọi khách hàng', 'Phỏng vấn', 'Họp kỹ thuật'][i], start: at(9, 13 + i), end: at(9, 14 + i), color: 'brand' as const })),
]
const fmtRange = (e: { start: Date; end: Date; allDay?: boolean }) =>
  e.allDay
    ? new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(e.start) + ' · cả ngày'
    : new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(e.start) +
      ' – ' + new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(e.end)

export function CalendarDemo() {
  const [events, setEvents] = useState(SAMPLE_EVENTS)
  const [open, setOpen] = useState<CalendarEvent | null>(null)
  const [log, setLog] = useState('Kéo trên lưới giờ để tạo, kéo sự kiện để dời, kéo cạnh dưới để đổi giờ kết thúc.')
  return (
    <>
      <DocExample
        id="calendar-basic"
        title="Lịch tuần / tháng / ngày / lịch trình"
        desc="Sự kiện chồng giờ tự chia cột, hàng “Cả ngày” cho sự kiện nhiều ngày, vạch đỏ giờ hiện tại, tô sáng giờ làm việc. Bấm tên ngày (tuần) hoặc “+n khác” (tháng) để xem ngày đó."
        code={'<BongCalendar\n  events={events}\n  defaultView="week"\n  onEventClick={(e) => openDetail(e)}\n  onRangeSelect={({ start, end, allDay }) => createEvent(start, end, allDay)}\n  onEventChange={(e, { start, end }) => updateEvent(e.id, start, end)}\n/>'}
      >
        <div className="flex flex-col gap-2">
          <BongCalendar
            events={events}
            defaultDate={WEEK}
            height={620}
            onEventClick={setOpen}
            onRangeSelect={({ start, end, allDay }) => {
              const e: CalendarEvent = { id: 'new' + Date.now(), title: 'Sự kiện mới', start, end, allDay, color: 'brand' }
              setEvents((l) => [...l, e])
              setLog(`Tạo: ${fmtRange(e)}`)
            }}
            onEventChange={(ev, n) => {
              setEvents((l) => l.map((x) => (x.id === ev.id ? { ...x, ...n } : x)))
              setLog(`Dời “${ev.title}” → ${fmtRange(n)}`)
            }}
            toolbarEnd={<BongButton size="small" appearance="primary" icon="add" onClick={() => {
              const e: CalendarEvent = { id: 'new' + Date.now(), title: 'Sự kiện mới', start: at(0, 13), end: at(0, 14), color: 'brand' }
              setEvents((l) => [...l, e]); setOpen(e)
            }}>Sự kiện mới</BongButton>}
          />
          <ValueBox label="Thao tác gần nhất">{log}</ValueBox>
        </div>
        <BongDialog
          open={!!open}
          onOpenChange={(o) => !o && setOpen(null)}
          title={open?.title}
          size="small"
          footer={(close) => (
            <>
              <BongButton appearance="danger" icon="delete" onClick={() => { setEvents((l) => l.filter((x) => x.id !== open?.id)); close() }}>Xoá</BongButton>
              <BongButton onClick={close}>Đóng</BongButton>
            </>
          )}
        >
          {open && (
            <BongDescriptions columns={1} size="small" items={[
              { label: 'Thời gian', value: fmtRange(open) },
              { label: 'Địa điểm', value: open.location },
            ]} />
          )}
        </BongDialog>
      </DocExample>
      <DocExample
        id="calendar-month"
        title="Chế độ tháng, chỉ đọc"
        desc="Bàn phím: mũi tên chuyển ngày, PageUp / PageDown đổi tháng, Enter (hoặc nhấp đúp) tạo sự kiện cả ngày. views giới hạn các chế độ được chọn."
        code={'<BongCalendar events={events} defaultView="month" views={["month", "agenda"]} />'}
      >
        <BongCalendar events={SAMPLE_EVENTS} defaultDate={WEEK} defaultView="month" views={['month', 'agenda']} height={560} />
      </DocExample>
    </>
  )
}

// ═══════════════ DateTimePicker
export function DateTimePickerDemo() {
  const [v, setV] = useState<Date | null>(new Date(2027, 0, 4, 9, 30))
  const [v2, setV2] = useState<Date | null>(null)
  return (
    <DocExample
      id="datetime-basic"
      title="Ngày + giờ trong một ô"
      desc="Chọn ngày ở lịch, chọn giờ ở cột bên phải là áp dụng luôn. “Bây giờ” lấy thời điểm hiện tại. step đổi bước giờ."
      code={'<BongDateTimePicker value={v} onChange={setV} />\n<BongDateTimePicker step={15} minDate={new Date()} value={v2} onChange={setV2} />'}
    >
      <div className="grid grid-cols-3 items-start gap-4">
        <BongField label="Bắt đầu cuộc họp"><BongDateTimePicker value={v} onChange={setV} /></BongField>
        <BongField label="Hẹn giờ gửi" hint="Bước 15 phút, từ hôm nay"><BongDateTimePicker step={15} minDate={new Date(2027, 0, 1)} value={v2} onChange={setV2} /></BongField>
        <ValueBox label="value">{v ? v.toISOString() : 'null'}</ValueBox>
      </div>
    </DocExample>
  )
}

// ═══════════════ Persona + HoverCard
const PEOPLE: PersonCardInfo[] = [
  { name: 'Nguyễn Thu Hà', title: 'Trưởng nhóm thiết kế', department: 'Phòng Sản phẩm', email: 'ha.nguyen@example.com', phone: '0912 345 678', location: 'Hà Nội · Tầng 5', presence: 'available' },
  { name: 'Trần Minh Quân', title: 'Kỹ sư phần mềm', department: 'Phòng Kỹ thuật', email: 'quan.tran@example.com', presence: 'busy', status: 'Đang họp đến 11:00' },
  { name: 'Lê Hoàng Anh', title: 'Chuyên viên kinh doanh', department: 'Phòng Kinh doanh', email: 'anh.le@example.com', phone: '0987 654 321', presence: 'out-of-office', status: 'Nghỉ phép đến 06/01' },
]
export function PersonaDemo() {
  return (
    <>
      <DocExample
        id="persona-sizes"
        title="Persona: avatar + tên + dòng phụ"
        desc="3 cỡ, trạng thái hiện diện, dòng phụ / dòng ba tuỳ ý."
        code={'<BongPersona name="Nguyễn Thu Hà" secondary="Trưởng nhóm thiết kế" presence="available" showPresenceText size="large" tertiary="Phòng Sản phẩm" />'}
      >
        <div className="flex flex-wrap items-center gap-8">
          <BongPersona size="small" name="Trần Minh Quân" presence="busy" />
          <BongPersona name="Lê Hoàng Anh" secondary="anh.le@example.com" presence="away" />
          <BongPersona size="large" name="Nguyễn Thu Hà" secondary="Trưởng nhóm thiết kế" tertiary="Phòng Sản phẩm" presence="available" showPresenceText />
        </div>
      </DocExample>
      <DocExample
        id="persona-hover"
        title="Thẻ người khi rê chuột (HoverCard)"
        desc="Rê chuột hoặc Tab tới tên để xem thẻ: chức danh, trạng thái, email (sao chép được), điện thoại. BongHoverCard dùng được cho mọi nội dung xem nhanh."
        code={'<BongHoverCard trigger={<button className="…">Nguyễn Thu Hà</button>}>\n  <BongPersonCard person={person} />\n</BongHoverCard>'}
      >
        <p className="m-0 text-300 leading-7">
          Người phụ trách:{' '}
          {PEOPLE.map((p, i) => (
            <span key={p.email}>
              <BongHoverCard trigger={<button type="button" className="cursor-pointer rounded border-0 bg-transparent p-0 font-sans text-300 font-semibold text-brand-fg underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-fluent">{p.name}</button>}>
                <BongPersonCard person={p} />
              </BongHoverCard>
              {i < PEOPLE.length - 1 ? ', ' : '.'}
            </span>
          ))}
        </p>
      </DocExample>
    </>
  )
}

// ═══════════════ Descriptions
export function DescriptionsDemo() {
  const [layout, setLayout] = useState<'horizontal' | 'vertical'>('horizontal')
  const [bordered, setBordered] = useState('true')
  return (
    <DocExample
      id="descriptions-basic"
      title="Thông tin chi tiết đơn hàng"
      desc="Tự giảm số cột khi khung hẹp. copy hiện nút sao chép khi rê chuột / focus. Giá trị rỗng hiện “—”."
      code={'<BongDescriptions\n  title="Đơn hàng #DH-2027-0142"\n  bordered\n  columns={3}\n  items={[\n    { label: "Mã đơn", value: "DH-2027-0142", copy: true },\n    { label: "Ghi chú", value: note, span: "full" },\n  ]}\n/>'}
    >
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <BongSegmented size="small" aria-label="Bố cục" value={layout} onChange={(v) => setLayout(v as typeof layout)} options={[{ label: 'Ngang', value: 'horizontal' }, { label: 'Dọc', value: 'vertical' }]} />
          <BongSegmented size="small" aria-label="Viền" value={bordered} onChange={setBordered} options={[{ label: 'Có viền', value: 'true' }, { label: 'Không viền', value: 'false' }]} />
        </div>
        <BongDescriptions
          title="Đơn hàng #DH-2027-0142"
          extra={<BongButton size="small" icon="edit">Sửa</BongButton>}
          layout={layout}
          bordered={bordered === 'true'}
          labelWidth={120}
          items={[
            { label: 'Mã đơn', value: 'DH-2027-0142', copy: true },
            { label: 'Trạng thái', value: <BongBadge appearance="tint" color="success" size="small">Đã giao</BongBadge> },
            { label: 'Ngày đặt', value: '04/01/2027 09:30' },
            { label: 'Khách hàng', value: 'Nguyễn Thu Hà' },
            { label: 'Điện thoại', value: '0912 345 678', copy: '0912345678' },
            { label: 'Email', value: 'ha.nguyen@example.com', copy: true },
            { label: 'Tổng tiền', value: <span className="font-semibold tabular-nums">1.250.000 ₫</span> },
            { label: 'Thanh toán', value: 'Chuyển khoản' },
            { label: 'Mã giảm giá', value: null },
            { label: 'Địa chỉ giao', value: '12 Phố Huế, Hai Bà Trưng, Hà Nội', span: 'full' },
          ]}
        />
      </div>
    </DocExample>
  )
}

// ═══════════════ Timeline
export function TimelineDemo() {
  const items: TimelineItem[] = [
    { title: 'Đặt hàng thành công', time: new Date(2027, 0, 4, 9, 30), icon: 'cart', color: 'success', description: 'Mã đơn DH-2027-0142' },
    { title: 'Đã xác nhận', time: new Date(2027, 0, 4, 10, 5), icon: 'checkmark', color: 'success' },
    { title: 'Đang giao hàng', time: new Date(2027, 0, 5, 8, 0), icon: 'vehicle-truck', color: 'brand', active: true, description: 'Shipper: Trần Văn B · 0901 234 567', extra: <BongButton size="small" icon="location">Theo dõi</BongButton> },
  ]
  return (
    <>
      <DocExample
        id="timeline-basic"
        title="Tiến trình đơn hàng"
        desc="Mốc đang diễn ra có chấm nhấp nháy; pending thêm mốc chờ nét đứt; reverse để mới nhất lên đầu."
        code={'<BongTimeline items={[{ title: "Đặt hàng", time: date, icon: "cart", color: "success" }, …]} pending="Chờ giao" />'}
      >
        <div className="grid grid-cols-2 gap-8">
          <BongTimeline items={items} pending="Giao thành công" />
          <BongTimeline
            mode="aside"
            items={[
              { title: 'Khởi động dự án', time: 'Th1 2027', color: 'neutral' },
              { title: 'Thiết kế xong', time: 'Th2 2027', color: 'success', description: 'Đã duyệt 42 màn hình' },
              { title: 'Phát hành beta', time: 'Th4 2027', color: 'brand', active: true },
              { title: 'Phát hành chính thức', time: 'Th6 2027', color: 'warning', description: 'Dự kiến' },
            ]}
          />
        </div>
      </DocExample>
      <DocExample id="timeline-alternate" title="Xen kẽ hai bên" desc="mode='alternate' cho trang giới thiệu, lịch sử công ty." code={'<BongTimeline mode="alternate" items={items} />'}>
        <BongTimeline
          mode="alternate"
          items={[
            { title: 'Thành lập', time: '2019', description: '5 thành viên đầu tiên', color: 'brand' },
            { title: 'Sản phẩm đầu tay', time: '2021', description: 'Đạt 10.000 người dùng', color: 'success' },
            { title: 'Mở văn phòng TP.HCM', time: '2023', color: 'brand' },
            { title: 'Hôm nay', time: '2027', description: '120 thành viên', color: 'warning', active: true },
          ]}
        />
      </DocExample>
    </>
  )
}

// ═══════════════ InlineEdit
export function InlineEditDemo() {
  const [title, setTitle] = useState('Kế hoạch ra mắt sản phẩm Q1')
  const [desc, setDesc] = useState('')
  const [email, setEmail] = useState('ha.nguyen@example.com')
  return (
    <DocExample
      id="inline-edit-basic"
      title="Sửa tại chỗ"
      desc="Bấm vào chữ (hoặc Tab tới rồi Enter / F2) để sửa. Enter lưu, Esc huỷ, rời ô cũng lưu. onSave trả Promise để hiện trạng thái đang lưu; reject để báo lỗi và giữ chế độ sửa."
      code={'<BongInlineEdit label="Tiêu đề" value={title} onSave={async (v) => { await api.rename(v); setTitle(v) }} />\n<BongInlineEdit label="Email" value={email} validate={(v) => /@/.test(v) ? null : "Email không hợp lệ"} onSave={setEmail} />'}
    >
      <div className="flex flex-col gap-4">
        <h2 className="m-0 text-600 font-semibold">
          <BongInlineEdit label="Tiêu đề" value={title} onSave={(v) => new Promise<void>((r) => setTimeout(() => (setTitle(v), r()), 700))} />
        </h2>
        <div className="grid grid-cols-[120px_1fr] items-baseline gap-x-3 gap-y-3 text-300">
          <span className="text-fg-3">Mô tả</span>
          <BongInlineEdit label="Mô tả" multiline value={desc} placeholder="Thêm mô tả…" onSave={setDesc} />
          <span className="text-fg-3">Email</span>
          <BongInlineEdit label="Email" value={email} validate={(v) => (/^\S+@\S+\.\S+$/.test(v) ? null : 'Email không hợp lệ')} onSave={setEmail} />
          <span className="text-fg-3">Lưu lỗi</span>
          <BongInlineEdit label="Trường lưu lỗi" value="Sửa rồi lưu thử" onSave={() => new Promise((_, rej) => setTimeout(() => rej(new Error('Máy chủ không phản hồi')), 600))} />
        </div>
      </div>
    </DocExample>
  )
}

// ═══════════════ ContextMenu
export function ContextMenuDemo() {
  const [last, setLast] = useState('—')
  const [pinned, setPinned] = useState(false)
  const files = ['Báo cáo tháng 12.xlsx', 'Hợp đồng mẫu.docx', 'Ảnh sự kiện.zip']
  return (
    <DocExample
      id="context-menu-basic"
      title="Menu chuột phải"
      desc="Bấm chuột phải (hoặc nhấn giữ trên cảm ứng; khi đang focus: Shift + F10 / phím Menu) vào một dòng. Cùng cấu trúc item với BongMenu, thêm menu con."
      code={'<BongContextMenu items={[{ key: "open", label: "Mở", icon: "open" }, { key: "share", label: "Chia sẻ", children: [...] }, { key: "d", divider: true }, { key: "delete", label: "Xoá", danger: true }]} onSelect={(k) => …}>\n  <div tabIndex={0}>…</div>\n</BongContextMenu>'}
    >
      <div className="grid grid-cols-[1fr_240px] gap-4">
        <ul className="m-0 flex list-none flex-col divide-y divide-stroke-3 rounded-md border border-stroke-2 p-0">
          {files.map((f) => (
            <li key={f}>
              <BongContextMenu
                onSelect={(k, it) => (k === 'pin' ? setPinned((p) => !p) : setLast(`${it.label} → ${f}`))}
                items={[
                  { key: 'open', label: 'Mở', icon: 'open', shortcut: 'Enter' },
                  { key: 'download', label: 'Tải xuống', icon: 'download' },
                  { key: 'share', label: 'Chia sẻ', icon: 'share', children: [{ key: 'link', label: 'Sao chép liên kết', icon: 'link' }, { key: 'email', label: 'Gửi qua email', icon: 'mail' }] },
                  { key: 'pin', label: 'Ghim lên đầu', checked: pinned },
                  { key: 'd1', divider: true },
                  { key: 'rename', label: 'Đổi tên', icon: 'edit', shortcut: 'F2' },
                  { key: 'delete', label: 'Xoá', icon: 'delete', danger: true, shortcut: 'Del' },
                ]}
              >
                <div tabIndex={0} className="flex cursor-default items-center gap-2 px-3 py-2 text-300 outline-none hover:bg-hover focus-visible:ring-fluent focus-visible:ring-inset">
                  <span className="flex-1">{f}</span>
                  <span className="text-200 text-fg-3">Chuột phải</span>
                </div>
              </BongContextMenu>
            </li>
          ))}
        </ul>
        <ValueBox label="Đã chọn">{last}</ValueBox>
      </div>
    </DocExample>
  )
}

// ═══════════════ Transfer
const PERMS = [
  { key: 'view', label: 'Xem dữ liệu', description: 'Mọi màn hình chỉ đọc' },
  { key: 'create', label: 'Tạo mới' },
  { key: 'edit', label: 'Chỉnh sửa' },
  { key: 'delete', label: 'Xoá', description: 'Không khôi phục được' },
  { key: 'export', label: 'Xuất Excel / PDF' },
  { key: 'import', label: 'Nhập dữ liệu' },
  { key: 'approve', label: 'Phê duyệt' },
  { key: 'users', label: 'Quản lý người dùng' },
  { key: 'audit', label: 'Xem nhật ký hệ thống', disabled: true, description: 'Chỉ quản trị viên cấp cao' },
  { key: 'settings', label: 'Cấu hình hệ thống' },
]
export function TransferDemo() {
  const [v, setV] = useState(['view', 'export'])
  return (
    <DocExample
      id="transfer-basic"
      title="Phân quyền cho vai trò"
      desc="Đánh dấu rồi bấm mũi tên, hoặc nhấp đúp một mục để chuyển ngay. Tìm không dấu trong từng danh sách; mục bị khoá không chuyển được."
      code={'<BongTransfer items={permissions} value={granted} onChange={setGranted} titles={["Quyền có thể cấp", "Đã cấp"]} />'}
    >
      <div className="flex flex-col gap-3">
        <BongTransfer items={PERMS} value={v} onChange={setV} titles={['Quyền có thể cấp', 'Đã cấp']} height={260} />
        <ValueBox label="value">{JSON.stringify(v)}</ValueBox>
      </div>
    </DocExample>
  )
}

// ═══════════════ Carousel
const SLIDES = [
  { title: 'Giao diện mới', text: 'Thiết kế lại theo Fluent 2, gọn và dễ đọc hơn.', bg: 'from-[#0f6cbd] to-[#3a96dd]' },
  { title: 'Chế độ tối', text: 'Tự đổi theo hệ điều hành hoặc chọn thủ công.', bg: 'from-[#1b1a19] to-[#4b4a48]' },
  { title: 'Phím tắt', text: 'Ctrl + K để mở bảng lệnh ở bất kỳ đâu.', bg: 'from-[#8764b8] to-[#b99ae4]' },
  { title: 'Xuất báo cáo', text: 'Excel, PDF, CSV chỉ với một lần bấm.', bg: 'from-[#0b6a0b] to-[#54b054]' },
]
export function CarouselDemo() {
  return (
    <>
      <DocExample
        id="carousel-basic"
        title="Băng chuyền tin nổi bật"
        desc="Vuốt / kéo, mũi tên, chấm, ← → khi focus. autoPlay dừng khi rê chuột, focus, bấm tạm dừng hoặc khi hệ điều hành bật giảm chuyển động."
        code={'<BongCarousel label="Có gì mới" autoPlay={5000}>\n  {slides.map((s) => <Slide key={s.title} {...s} />)}\n</BongCarousel>'}
      >
        <BongCarousel label="Có gì mới" autoPlay={5000}>
          {SLIDES.map((s) => (
            <div key={s.title} className={`flex h-48 flex-col justify-end rounded-md bg-linear-to-br ${s.bg} px-16 py-6 text-white`}>
              <div className="text-600 font-semibold">{s.title}</div>
              <div className="text-300 opacity-90">{s.text}</div>
            </div>
          ))}
        </BongCarousel>
      </DocExample>
      <DocExample
        id="carousel-cards"
        title="Nhiều thẻ một lúc"
        desc="perView hiện nhiều trang cùng lúc; arrows='bottom' + indicator='count' cho dải thẻ sản phẩm."
        code={'<BongCarousel perView={3} arrows="bottom" indicator="count" loop={false}>{cards}</BongCarousel>'}
      >
        <BongCarousel label="Sản phẩm gợi ý" perView={3} arrows="bottom" indicator="count" loop={false}>
          {['Bàn phím cơ', 'Chuột không dây', 'Tai nghe', 'Màn hình 27"', 'Đế tản nhiệt', 'Webcam 4K', 'Loa mini'].map((n, i) => (
            <div key={n} className="flex flex-col gap-2 rounded-md border border-stroke-2 bg-surface p-3">
              <div className="grid h-24 place-items-center rounded bg-surface-3 text-fg-3"><span className="text-500 font-semibold">{i + 1}</span></div>
              <div className="text-300 font-semibold">{n}</div>
              <div className="text-200 text-fg-3 tabular-nums">{((i + 3) * 249000).toLocaleString('vi-VN')} ₫</div>
            </div>
          ))}
        </BongCarousel>
      </DocExample>
    </>
  )
}

// ═══════════════ Anchor
const SECTIONS = [
  { id: 'a-intro', title: 'Giới thiệu' },
  { id: 'a-install', title: 'Cài đặt', children: [{ id: 'a-npm', title: 'Qua npm' }, { id: 'a-registry', title: 'Qua registry' }] },
  { id: 'a-usage', title: 'Cách dùng' },
  { id: 'a-theme', title: 'Theme' },
  { id: 'a-faq', title: 'Câu hỏi thường gặp' },
]
export function AnchorDemo() {
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  const flatList = SECTIONS.flatMap((s) => [s, ...(s.children ?? [])])
  return (
    <DocExample
      id="anchor-basic"
      title="Mục lục bám theo cuộn"
      desc="Cuộn khung bên trái: mục đang xem được tô. Bấm một mục để cuộn mượt tới đó (focus chuyển theo). container cho vùng cuộn riêng; mặc định là cửa sổ."
      code={'<BongAnchor items={[{ id: "intro", title: "Giới thiệu" }, { id: "install", title: "Cài đặt", children: [...] }]} />'}
    >
      <div className="grid grid-cols-[1fr_200px] gap-6">
        <div ref={setBox} tabIndex={0} role="region" aria-label="Nội dung mẫu" className="bong-scroll h-72 overflow-y-auto rounded-md border border-stroke-2 p-4 outline-none focus-visible:ring-fluent">
          {flatList.map((s) => (
            <section key={s.id} id={s.id} className="mb-6 outline-none">
              <h3 className="mt-0 mb-2 text-400 font-semibold">{s.title}</h3>
              <p className="m-0 text-300 text-fg-2">Nội dung mẫu cho phần “{s.title}”. Đoạn văn đủ dài để có thể cuộn và thấy mục lục bên phải đổi theo vị trí đang đọc.</p>
              <p className="mt-2 mb-0 text-300 text-fg-2">Thêm một đoạn nữa để phần này cao hơn một chút, giúp minh hoạ việc tô mục đang xem khi cuộn qua từng phần.</p>
            </section>
          ))}
        </div>
        {box && <BongAnchor items={SECTIONS} container={box} offset={12} />}
      </div>
    </DocExample>
  )
}

// ═══════════════ Gauge + Sparkline
export function GaugeDemo() {
  const [v, setV] = useState(72)
  return (
    <DocExample
      id="gauge-basic"
      title="Đồng hồ chỉ số"
      desc="bands tô màu theo ngưỡng (vạch mảnh ngoài vòng), target là vạch mục tiêu. role='meter' kèm aria-valuetext."
      code={'<BongGauge label="Mức sử dụng CPU" value={72} format={(v) => v + "%"} bands={[{ to: 60, color: "success", label: "Bình thường" }, { to: 85, color: "warning", label: "Cao" }, { to: 100, color: "danger", label: "Quá tải" }]} />'}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-around gap-6">
          <BongGauge label="Mức sử dụng CPU" value={v} format={(x) => `${x}%`} bands={[{ to: 60, color: 'success', label: 'Bình thường' }, { to: 85, color: 'warning', label: 'Cao' }, { to: 100, color: 'danger', label: 'Quá tải' }]} />
          <BongGauge label="Hoàn thành mục tiêu quý" value={83} target={90} format={(x) => `${x}%`} caption="Mục tiêu 90%" />
          <BongGauge label="Điểm hài lòng" value={4.3} min={1} max={5} format={(x) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} bands={[{ to: 2.5, color: 'danger' }, { to: 3.5, color: 'warning' }, { to: 5, color: 'success' }]} size={160} />
        </div>
        <div className="flex gap-2">
          {[35, 72, 95].map((x) => <BongButton key={x} size="small" onClick={() => setV(x)}>CPU {x}%</BongButton>)}
        </div>
      </div>
    </DocExample>
  )
}

export function SparklineDemo() {
  const rows = [
    { name: 'Doanh thu', value: '1,24 tỷ', data: [62, 70, 66, 74, 80, 78, 92, 96, 101, 98, 110, 124], color: 'trend' as const },
    { name: 'Đơn hàng', value: '3.480', data: [310, 290, 305, 330, 312, 298, 340, 352, 330, 360, 372, 348], color: 'brand' as const },
    { name: 'Tỷ lệ huỷ', value: '2,1%', data: [3.4, 3.1, 3.3, 2.9, 2.8, 2.6, 2.7, 2.4, 2.3, 2.5, 2.2, 2.1], color: 'trend' as const },
  ]
  return (
    <DocExample
      id="sparkline-basic"
      title="Xu hướng mini trong thẻ và bảng"
      desc="Không trục, không tooltip — chỉ để thấy hướng đi. color='trend' xanh khi tăng, đỏ khi giảm. Trình đọc màn hình đọc tóm tắt thấp nhất / cao nhất / mới nhất / % thay đổi."
      code={'<BongSparkline values={data} type="area" color="trend" />\n<BongSparkline values={data} type="bar" />'}
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-3">
          {rows.map((r) => (
            <div key={r.name} className="flex items-end justify-between rounded-md border border-stroke-2 bg-surface p-3">
              <div>
                <div className="text-200 text-fg-3">{r.name}</div>
                <div className="text-600 font-semibold tabular-nums">{r.value}</div>
              </div>
              <BongSparkline values={r.data} type="area" color={r.color} width={110} height={36} />
            </div>
          ))}
        </div>
        <table className="w-full border-collapse text-300">
          <thead><tr className="border-b border-stroke-2 text-start text-200 text-fg-3"><th className="py-1.5 text-start font-semibold">Sản phẩm</th><th className="text-start font-semibold">12 tháng (line)</th><th className="text-start font-semibold">Theo tuần (bar)</th><th className="text-start font-semibold">Min / max</th></tr></thead>
          <tbody>
            {['Áo thun', 'Quần jean', 'Giày thể thao'].map((p, i) => (
              <tr key={p} className="border-b border-stroke-3">
                <td className="py-2">{p}</td>
                <td><BongSparkline values={rows[i].data} /></td>
                <td><BongSparkline values={rows[(i + 1) % 3].data} type="bar" color="neutral" /></td>
                <td><BongSparkline values={rows[(i + 2) % 3].data} showMinMax showLast={false} color="neutral" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DocExample>
  )
}

// ═══════════════ CodeBlock + Copy
export function CodeBlockDemo() {
  return (
    <>
      <DocExample
        id="code-basic"
        title="Khối mã có tô màu"
        desc="Tô màu cơ bản cho ts / js / json / html / css / bash / sql / cs bằng regex — không thư viện ngoài. Số dòng, dòng tô sáng, nút sao chép."
        code={'<BongCodeBlock title="api.ts" language="ts" lineNumbers highlight={[3]} code={source} />'}
      >
        <div className="grid grid-cols-2 gap-4">
          <BongCodeBlock
            title="api.ts"
            language="ts"
            lineNumbers
            highlight={[3]}
            code={`// Gọi API lấy danh sách đơn hàng
export async function getOrders(page = 1): Promise<Order[]> {
  const res = await fetch(\`/api/orders?page=\${page}\`)
  if (!res.ok) throw new Error('Lỗi ' + res.status)
  return res.json()
}`}
          />
          <BongCodeBlock
            language="json"
            code={`{
  "registries": {
    "@bong": "https://daoduchieu1712.github.io/bong-ui/r/{name}.json"
  },
  "strict": true,
  "retries": 3
}`}
          />
          <BongCodeBlock language="bash" title="Terminal" code={`# cài bộ component qua shadcn registry
npx shadcn add @bong/bong-ui
npm run dev`} />
          <BongCodeBlock language="sql" title="query.sql" code={`SELECT id, name, total
FROM orders
WHERE status = 'paid' AND total > 1000000 -- đơn trên 1 triệu
ORDER BY created_at DESC;`} />
        </div>
      </DocExample>
      <DocExample
        id="copy-button"
        title="Nút sao chép"
        desc="Đổi sang dấu tích “Đã sao chép” 1,5 giây và báo cho trình đọc màn hình. Có cách dự phòng khi trình duyệt chặn Clipboard API."
        code={'<BongCopyButton text={apiKey} label="Sao chép API key" />\n<BongCopyButton text={link} appearance="outline">Sao chép liên kết</BongCopyButton>'}
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1 rounded-md border border-stroke-2 bg-surface-2 py-0.5 ps-3 pe-0.5 font-mono text-300">sk_live_4f9a…b21c <BongCopyButton text="sk_live_4f9a7d2e8c1b21c" label="Sao chép API key" /></span>
          <BongCopyButton text="https://daoduchieu1712.github.io/bong-ui/" appearance="outline" size="medium">Sao chép liên kết</BongCopyButton>
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ Link, InfoTip, Kbd
export function LinkDemo() {
  return (
    <>
      <DocExample
        id="link-basic"
        title="Liên kết"
        desc="inline luôn gạch chân trong đoạn văn (không chỉ dựa vào màu). Liên kết ngoài tự mở tab mới, có icon ↗ và báo “(mở tab mới)” cho trình đọc màn hình."
        code={'<BongLink href="/settings">Cài đặt</BongLink>\n<BongLink inline href="https://fluent2.microsoft.design">Fluent 2</BongLink>\n<BongLink appearance="subtle" href="#">Trợ giúp</BongLink>'}
      >
        <div className="flex flex-col gap-3 text-300">
          <div className="flex flex-wrap gap-6">
            <BongLink href="#/link">Liên kết thường</BongLink>
            <BongLink appearance="subtle" href="#/link">Liên kết nhẹ</BongLink>
            <BongLink href="https://fluent2.microsoft.design">Fluent 2 (ngoài)</BongLink>
            <BongLink disabled href="#/link">Bị khoá</BongLink>
          </div>
          <p className="m-0 max-w-prose text-fg-2">
            Bộ component theo ngôn ngữ thiết kế <BongLink inline href="https://fluent2.microsoft.design">Microsoft Fluent 2</BongLink>, xem thêm phần <BongLink inline href="#/button">Button</BongLink> để biết khi nào dùng nút thay cho liên kết.
          </p>
        </div>
      </DocExample>
      <DocExample
        id="infotip-basic"
        title="InfoTip — giải thích cạnh nhãn"
        desc="mode='tooltip' (mặc định) cho chữ ngắn; mode='popover' khi cần liên kết hoặc nội dung dài (bấm để mở)."
        code={'<label>Hạn mức <BongInfoTip label="Hạn mức" content="Tổng số tiền tối đa được chi trong tháng." /></label>'}
      >
        <div className="flex flex-col gap-3 text-300">
          <span className="flex items-center gap-1 font-semibold">Hạn mức tháng <BongInfoTip label="Hạn mức tháng" content="Tổng số tiền tối đa được chi trong một tháng, tính từ ngày 1." /></span>
          <span className="flex items-center gap-1 font-semibold">Mã số thuế <BongInfoTip mode="popover" label="Mã số thuế" content={<>Gồm 10 hoặc 13 chữ số. <BongLink inline href="#/link">Tra cứu mã số thuế</BongLink></>} /></span>
        </div>
      </DocExample>
      <DocExample
        id="kbd-basic"
        title="Phím tắt (Kbd)"
        desc="'Mod' tự đổi thành ⌘ trên Mac, Ctrl trên Windows / Linux."
        code={'<BongKbd keys="Mod+K" />  <BongKbd keys="Ctrl+Shift+P" />  <BongKbd keys={["↑", "↓"]} />'}
      >
        <div className="flex flex-wrap items-center gap-6 text-300 text-fg-2">
          <span className="flex items-center gap-2">Mở bảng lệnh <BongKbd keys="Mod+K" /></span>
          <span className="flex items-center gap-2">Lưu <BongKbd keys="Mod+S" /></span>
          <span className="flex items-center gap-2">Di chuyển <BongKbd keys={['↑', '↓']} /></span>
          <span className="flex items-center gap-2">Cỡ vừa <BongKbd size="medium" keys="Ctrl+Shift+P" /></span>
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ QR code
export function QRCodeDemo() {
  const qr = useRef<QRCodeHandle>(null)
  const [text, setText] = useState('https://daoduchieu1712.github.io/bong-ui/')
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  return (
    <>
      <DocExample
        id="qrcode-basic"
        title="Mã QR từ chuỗi bất kỳ"
        desc="Bộ mã hoá viết sẵn (ISO 18004, chế độ byte UTF-8, phiên bản 1–40) — không thư viện ngoài. Mức sửa lỗi cao hơn chịu được hư hỏng / logo che nhiều hơn nhưng mã dày hơn."
        code={'const ref = useRef<QRCodeHandle>(null)\n<BongQRCode ref={ref} value={url} size={180} />\nref.current.downloadPng("ma-qr.png")'}
      >
        <div className="grid grid-cols-[1fr_auto] items-start gap-6">
          <div className="flex flex-col gap-3">
            <BongField label="Nội dung">
              <textarea aria-label="Nội dung mã QR" value={text} onChange={(e) => setText(e.target.value)} rows={3} className="w-full rounded border border-stroke bg-surface p-2 font-sans text-300 text-fg outline-none focus:border-brand focus:ring-fluent" />
            </BongField>
            <BongSegmented size="small" aria-label="Mức sửa lỗi" value={ecc} onChange={(v) => setEcc(v as typeof ecc)} options={[{ label: 'L · 7%', value: 'L' }, { label: 'M · 15%', value: 'M' }, { label: 'Q · 25%', value: 'Q' }, { label: 'H · 30%', value: 'H' }]} />
            <div className="flex gap-2">
              <BongButton size="small" icon="download" onClick={() => qr.current?.downloadPng('ma-qr.png')}>Tải PNG</BongButton>
              <BongCopyButton text={() => qr.current?.toSvg() ?? ''} appearance="outline">Sao chép SVG</BongCopyButton>
            </div>
          </div>
          {text ? <BongQRCode ref={qr} value={text} ecc={ecc} size={180} /> : <div className="grid size-45 place-items-center rounded border border-dashed border-stroke-2 text-200 text-fg-3">Nhập nội dung</div>}
        </div>
      </DocExample>
      <DocExample
        id="qrcode-logo"
        title="Có logo, đổi màu"
        desc="Có logo thì tự dùng mức H. Giữ màu tối trên nền sáng để mọi máy quét đọc được (mã đảo màu nhiều ứng dụng không quét được)."
        code={'<BongQRCode value="WIFI:T:WPA;S:VanPhong;P:matkhau;;" logo="/logo.svg" color="#0f6cbd" />'}
      >
        <div className="flex flex-wrap items-end gap-8">
          <figure className="m-0 flex flex-col items-center gap-2"><BongQRCode value="WIFI:T:WPA;S:VanPhong-5G;P:matkhau123;;" label="Mã QR kết nối Wi-Fi VanPhong-5G" size={140} /><figcaption className="text-200 text-fg-3">Wi-Fi</figcaption></figure>
          <figure className="m-0 flex flex-col items-center gap-2"><BongQRCode value="https://daoduchieu1712.github.io/bong-ui/" color="#0f6cbd" logo={LOGO} size={140} /><figcaption className="text-200 text-fg-3">Logo + màu brand</figcaption></figure>
          <figure className="m-0 flex flex-col items-center gap-2"><BongQRCode value={'BEGIN:VCARD\nVERSION:3.0\nFN:Nguyễn Thu Hà\nTEL:0912345678\nEMAIL:ha.nguyen@example.com\nEND:VCARD'} label="Mã QR danh thiếp Nguyễn Thu Hà" size={140} /><figcaption className="text-200 text-fg-3">Danh thiếp (vCard)</figcaption></figure>
        </div>
      </DocExample>
    </>
  )
}
const LOGO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#0f6cbd"/><path d="M7 6h6a3 3 0 0 1 0 6H7zm0 6h7a3 3 0 0 1 0 6H7z" fill="none" stroke="#fff" stroke-width="2.2"/></svg>')}`

// ═══════════════ Signature
export function SignatureDemo() {
  const pad = useRef<SignaturePadHandle>(null)
  const [empty, setEmpty] = useState(true)
  const [img, setImg] = useState<string | null>(null)
  return (
    <DocExample
      id="signature-basic"
      title="Ký xác nhận"
      desc="Vẽ bằng chuột, bút (theo lực bấm) hoặc ngón tay; nét mượt, dày mỏng theo tốc độ. Người dùng bàn phím chọn “Gõ tên”. Xuất PNG / JPEG / SVG."
      code={'const ref = useRef<SignaturePadHandle>(null)\n<BongSignaturePad ref={ref} onChange={(empty) => setCanSubmit(!empty)} />\nconst png = ref.current.toDataURL()\nconst blob = await ref.current.toBlob()'}
    >
      <div className="grid grid-cols-[1fr_220px] gap-6">
        <div className="flex flex-col gap-3">
          <BongSignaturePad ref={pad} label="Chữ ký người nhận hàng" onChange={setEmpty} />
          <div><BongButton appearance="primary" icon="checkmark" disabled={empty} onClick={() => setImg(pad.current!.toDataURL())}>Xác nhận chữ ký</BongButton></div>
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-300 font-semibold">Ảnh xuất ra</div>
          {img ? <img src={img} alt="Chữ ký đã xác nhận" className="w-full rounded border border-stroke-2 bg-white" /> : <p className="m-0 text-300 text-fg-3">Ký rồi bấm “Xác nhận”.</p>}
        </div>
      </div>
    </DocExample>
  )
}

// ═══════════════ Watermark
export function WatermarkDemo() {
  return (
    <DocExample
      id="watermark-basic"
      title="Hình mờ tên người xem"
      desc="Lặp chữ nghiêng phủ nội dung — răn đe chụp màn hình rò rỉ. Không chặn bấm / chọn chữ, ẩn khỏi trình đọc màn hình, tự vẽ lại nếu bị xoá bằng DevTools. Chỉ là lớp răn đe, không thay cho phân quyền."
      code={'<BongWatermark text={["Nguyễn Thu Hà", "04/01/2027 09:30"]}>\n  <Report />\n</BongWatermark>'}
    >
      <BongWatermark text={['Nguyễn Thu Hà', 'ha.nguyen@example.com', '04/01/2027 09:30']}>
        <div className="flex flex-col gap-3 rounded-md border border-stroke-2 bg-surface p-5">
          <h3 className="m-0 text-500 font-semibold">Báo cáo nội bộ — Quý 4/2026</h3>
          <p className="m-0 max-w-prose text-300 text-fg-2">Nội dung chỉ dành cho người nhận. Thử bôi đen chữ hoặc bấm nút bên dưới: hình mờ không cản trở thao tác.</p>
          <BongDescriptions columns={3} size="small" items={[{ label: 'Doanh thu', value: '12,4 tỷ' }, { label: 'Tăng trưởng', value: '+18%' }, { label: 'Khách hàng mới', value: '1.240' }]} />
          <div><BongButton size="small" icon="download">Tải báo cáo</BongButton></div>
        </div>
      </BongWatermark>
    </DocExample>
  )
}

// ═══════════════ BackTop
export function BackTopDemo() {
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  return (
    <DocExample
      id="backtop-basic"
      title="Lên đầu trang"
      desc="Hiện sau khi cuộn quá visibilityHeight, vòng tròn cho biết đã đọc bao nhiêu. Mặc định gắn vào cửa sổ (fixed); ví dụ này gắn vào khung cuộn riêng (position='absolute')."
      code={'<BongBackTop />  // cả trang\n<div className="relative"><div ref={setBox} className="overflow-auto">…</div><BongBackTop target={box} position="absolute" visibilityHeight={150} /></div>'}
    >
      <div className="relative">
        <div ref={setBox} tabIndex={0} role="region" aria-label="Nội dung dài" className="bong-scroll h-64 overflow-y-auto rounded-md border border-stroke-2 p-4 outline-none focus-visible:ring-fluent">
          {Array.from({ length: 30 }, (_, i) => <p key={i} className="m-0 py-1.5 text-300 text-fg-2">Dòng nội dung {i + 1} — cuộn xuống để thấy nút lên đầu trang.</p>)}
        </div>
        {box && <BongBackTop target={box} position="absolute" visibilityHeight={150} offset={[16, 16]} />}
      </div>
    </DocExample>
  )
}

// ═══════════════ VirtualList
type Row = { id: number; name: string; email: string; note?: string }
const NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ']
const GIVEN = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khánh', 'Lan', 'Minh', 'Ngọc', 'Quân', 'Thảo', 'Vy']
const makeRows = (from: number, n: number): Row[] =>
  Array.from({ length: n }, (_, k) => {
    const i = from + k
    const name = `${NAMES[i % 10]} ${GIVEN[(i * 7) % 12]}`
    return { id: i + 1, name, email: `user${i + 1}@example.com`, note: i % 5 === 0 ? 'Ghi chú dài hơn để dòng này cao hơn các dòng khác: khách hàng thân thiết, ưu tiên hỗ trợ trong giờ hành chính.' : undefined }
  })
const BIG = makeRows(0, 100000)

export function VirtualListDemo() {
  const list = useRef<VirtualListHandle>(null)
  const [jump, setJump] = useState('50000')
  const [feed, setFeed] = useState(() => makeRows(0, 40))
  const [loading, setLoading] = useState(false)
  return (
    <>
      <DocExample
        id="virtual-basic"
        title="100.000 dòng"
        desc="Chỉ vẽ các dòng đang thấy (+ overscan). Cuộn tới dòng bất kỳ qua ref.scrollToIndex."
        code={'<BongVirtualList ref={ref} items={rows} itemHeight={48} height={360} renderItem={(r) => <PersonRow r={r} />} />\nref.current.scrollToIndex(49999, "center")'}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <input aria-label="Đến dòng" value={jump} onChange={(e) => setJump(e.target.value.replace(/\D/g, ''))} className="h-7 w-28 rounded border border-stroke bg-surface px-2 font-sans text-300 text-fg tabular-nums outline-none focus:border-brand focus:ring-fluent" />
            <BongButton size="small" onClick={() => list.current?.scrollToIndex(Math.max(0, Math.min(BIG.length - 1, Number(jump) - 1)), 'center')}>Đến dòng</BongButton>
            <span className="text-200 text-fg-3">{BIG.length.toLocaleString('vi-VN')} dòng</span>
          </div>
          <BongVirtualList
            ref={list}
            items={BIG}
            itemHeight={48}
            height={340}
            getKey={(r) => r.id}
            className="rounded-md border border-stroke-2"
            renderItem={(r) => (
              <div className="flex h-full items-center gap-3 border-b border-stroke-3 px-3">
                <span className="w-16 text-200 text-fg-3 tabular-nums">#{r.id.toLocaleString('vi-VN')}</span>
                <BongPersona size="small" name={r.name} />
                <span className="ms-auto text-200 text-fg-3">{r.email}</span>
              </div>
            )}
          />
        </div>
      </DocExample>
      <DocExample
        id="virtual-infinite"
        title="Dòng cao khác nhau + cuộn vô hạn"
        desc="variableHeight đo chiều cao thật của từng dòng; onEndReached tải thêm khi gần cuối."
        code={'<BongVirtualList variableHeight itemHeight={56} items={feed} onEndReached={loadMore} footer={loading && <Spinner />} … />'}
      >
        <BongVirtualList
          items={feed}
          itemHeight={56}
          variableHeight
          height={320}
          getKey={(r) => r.id}
          className="rounded-md border border-stroke-2"
          onEndReached={() => {
            if (loading || feed.length >= 400) return
            setLoading(true)
            setTimeout(() => (setFeed((f) => [...f, ...makeRows(f.length, 40)]), setLoading(false)), 600)
          }}
          footer={<div className="py-3 text-center text-200 text-fg-3">{loading ? 'Đang tải thêm…' : feed.length >= 400 ? 'Đã hết dữ liệu' : ''}</div>}
          renderItem={(r) => (
            <div className="flex flex-col gap-0.5 border-b border-stroke-3 px-3 py-2">
              <span className="text-300 font-semibold">{r.name} <span className="font-normal text-fg-3">· #{r.id}</span></span>
              {r.note && <span className="text-200 text-fg-2">{r.note}</span>}
            </div>
          )}
        />
      </DocExample>
    </>
  )
}
