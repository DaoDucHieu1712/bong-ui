import { useState } from 'react'
import {
  BongAccordion, BongAvatar, BongBreadcrumb, BongButton, BongCard, BongDatePicker, BongDateRangePicker, BongDialog, BongDivider, BongDrawer,
  BongField, BongFileUpload, BongInput, BongMessageBar, BongProgressBar, BongRadioGroup, BongSelect, BongSkeleton, BongSpinner, BongTabs,
  BongTextarea, BongTooltip, BongTour, BongTreeSelect, toast, type DateRange, type TourStep, type UploadFile,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { fakeUpload, L, levelOptions, orgTree, people } from './shared'

export function TabsDemo() {
  const [tab, setTab] = useState('overview')
  const [tab2, setTab2] = useState('a')
  const PANEL: Record<string, string> = { overview: 'Nội dung tab Tổng quan.', risks: '57 rủi ro đang theo dõi.', actions: '8 hành động khắc phục.', history: 'Nhật ký thay đổi.' }
  return (
    <>
      <DocExample title="Có icon và số đếm" code={`<BongTabs value={tab} onChange={setTab} tabs={tabs}>
  {(key) => <Panel tab={key} />}
</BongTabs>`}>
        <BongTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'overview', label: 'Tổng quan', icon: 'data-bar' },
            { key: 'risks', label: 'Rủi ro', icon: 'shield-error', count: 57 },
            { key: 'actions', label: 'Hành động', icon: 'flag', count: 8 },
            { key: 'history', label: 'Lịch sử', icon: 'clock' },
            { key: 'locked', label: 'Bị khoá', icon: 'lock', disabled: true },
          ]}
        >
          {(k) => <p className={L.muted}>{PANEL[k]}</p>}
        </BongTabs>
      </DocExample>
      <DocExample title="Subtle, small, dọc">
        <BongTabs value={tab2} onChange={setTab2} size="small" appearance="subtle" tabs={[{ key: 'a', label: 'Tuần' }, { key: 'b', label: 'Tháng' }, { key: 'c', label: 'Quý' }]} />
        <BongTabs value={tab2} onChange={setTab2} vertical tabs={[{ key: 'a', label: 'Thông tin chung', icon: 'info' }, { key: 'b', label: 'Đánh giá', icon: 'data-bar' }, { key: 'c', label: 'Đính kèm', icon: 'attach' }]}>
          {(k) => <p className={L.muted}>Đang xem: {k}</p>}
        </BongTabs>
      </DocExample>
    </>
  )
}

export function BreadcrumbDemo() {
  return (
    <DocExample title="Cơ bản" code={"<BongBreadcrumb items={[{ label: 'Trang chủ', icon: 'home' }, …]} />"}>
      <BongBreadcrumb items={[{ label: 'Trang chủ', icon: 'home' }, { label: 'Sổ đăng ký rủi ro' }, { label: 'RR-1024' }]} />
      <BongBreadcrumb size="small" items={[{ label: 'Báo cáo' }, { label: 'Quý 4/2026' }, { label: 'Khối Tín dụng' }]} />
    </DocExample>
  )
}

export function AccordionDemo() {
  const [open, setOpen] = useState(['a1'])
  return (
    <DocExample title="Mở nhiều mục" code={`<BongAccordion value={open} onChange={setOpen} multiple items={[
  { key: 'a1', title: 'Phạm vi', content: <Scope /> }, …
]} />`}>
      <BongAccordion
        value={open}
        onChange={setOpen}
        multiple
        items={[
          { key: 'a1', title: 'Phạm vi đánh giá', icon: 'document', content: 'Toàn bộ khối kinh doanh và hỗ trợ, kỳ 01/01–31/12/2026.' },
          { key: 'a2', title: 'Phương pháp chấm điểm', icon: 'data-bar', content: 'Điểm = Khả năng xảy ra (1–5) × Mức độ ảnh hưởng (1–5).' },
          { key: 'a3', title: 'Bị khoá', icon: 'lock', disabled: true },
        ]}
      />
    </DocExample>
  )
}

export function MessageBarDemo() {
  const [show, setShow] = useState(true)
  return (
    <DocExample title="4 mức" code={'<BongMessageBar intent="warning" title="Cảnh báo">3 rủi ro sắp quá hạn.</BongMessageBar>'}>
      {show && <BongMessageBar intent="info" title="Thông tin" dismissible onDismiss={() => setShow(false)} actions={<BongButton size="small">Xem lịch</BongButton>}>Kỳ đánh giá rủi ro Q4/2026 sẽ khoá vào 31/12.</BongMessageBar>}
      <BongMessageBar intent="success" title="Đã lưu">Rủi ro RR-1024 đã được cập nhật.</BongMessageBar>
      <BongMessageBar intent="warning" title="Cảnh báo">3 rủi ro sắp quá hạn xử lý.</BongMessageBar>
      <BongMessageBar intent="error" title="Lỗi" layout="multiline" actions={<><BongButton size="small" appearance="primary">Thử lại</BongButton><BongButton size="small">Chi tiết</BongButton></>}>
        Không thể đồng bộ dữ liệu từ hệ thống core. Vui lòng thử lại hoặc liên hệ quản trị.
      </BongMessageBar>
    </DocExample>
  )
}

export function ToastDemo() {
  return (
    <DocExample title="Gọi từ bất kỳ đâu (kể cả ngoài component)" code={`import { toast } from '@/bong-ui'

toast.success('Đã lưu', 'Rủi ro RR-1024 đã được cập nhật.')
toast.error('Lưu thất bại', 'Mất kết nối', { action: { label: 'Thử lại', onClick: retry } })`}>
      <div className={L.row}>
        <BongButton onClick={() => toast.success('Đã lưu thay đổi', 'Rủi ro RR-1024 đã được cập nhật.')}>Success</BongButton>
        <BongButton onClick={() => toast.error('Lưu thất bại', 'Mất kết nối máy chủ.', { action: { label: 'Thử lại', onClick: () => toast.info('Đang thử lại…') } })}>Error + hành động</BongButton>
        <BongButton onClick={() => toast.warning('Sắp quá hạn', '3 rủi ro đến hạn trong 2 ngày.')}>Warning</BongButton>
        <BongButton onClick={() => toast.info('Đang xuất báo cáo', 'Bạn sẽ nhận email khi hoàn tất.', { duration: 0 })}>Info (không tự đóng)</BongButton>
        <BongButton appearance="subtle" onClick={() => toast.clear()}>Đóng tất cả</BongButton>
      </div>
    </DocExample>
  )
}

export function ProgressDemo() {
  return (
    <DocExample title="Xác định / không xác định" code={'<BongProgressBar value={0.62} label="Hoàn thành đánh giá" showValue />'}>
      <div className={L.grid}>
        <BongProgressBar value={0.62} label="Hoàn thành đánh giá" showValue thickness="large" />
        <BongProgressBar label="Đang đồng bộ…" />
        <BongProgressBar value={0.9} color="error" label="Hạn mức sử dụng" showValue thickness="large" />
        <BongProgressBar value={0.75} color="warning" label="Ngân sách khắc phục" showValue />
      </div>
    </DocExample>
  )
}

export function SpinnerDemo() {
  return (
    <DocExample title="Kích thước & nhãn" code={'<BongSpinner label="Đang tải dữ liệu…" />'}>
      <div className={L.row}>
        <BongSpinner size="tiny" /><BongSpinner size="extra-small" /><BongSpinner size="small" /><BongSpinner /><BongSpinner size="large" />
        <BongSpinner label="Đang tải dữ liệu…" /><BongSpinner label="Đang xử lý" labelPosition="below" />
      </div>
    </DocExample>
  )
}

export function SkeletonDemo() {
  return (
    <DocExample title="Khung card đang tải" code={'<BongSkeleton shape="text" lines={3} />'}>
      <div className={L.grid3}>
        {[1, 2, 3].map((i) => (
          <BongCard key={i}>
            <div className="flex items-center gap-2"><BongSkeleton shape="circle" width="40px" /><div className="flex-1"><BongSkeleton shape="text" lines={2} /></div></div>
            <BongSkeleton height="80px" />
          </BongCard>
        ))}
      </div>
    </DocExample>
  )
}

export function DialogDemo() {
  const [create, setCreate] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [unit, setUnit] = useState<any>('credit-sme')
  const [date, setDate] = useState<Date | null>(new Date(2026, 11, 11))
  return (
    <>
      <DocExample title="Form ngắn & xác nhận" code={`<BongDialog open={open} onOpenChange={setOpen} title="Xoá rủi ro?" size="small" type="alert"
  footer={(close) => <>
    <BongButton onClick={close}>Hủy</BongButton>
    <BongButton appearance="danger" onClick={remove}>Xoá</BongButton>
  </>}>
  Không thể hoàn tác.
</BongDialog>`}>
        <div className={L.row}><BongButton appearance="primary" onClick={() => setCreate(true)}>Tạo rủi ro</BongButton><BongButton appearance="danger" onClick={() => setConfirm(true)}>Xoá rủi ro</BongButton></div>
      </DocExample>
      <BongDialog
        open={create}
        onOpenChange={setCreate}
        title="Tạo rủi ro mới"
        footer={(close) => <><BongButton onClick={close}>Hủy</BongButton><BongButton appearance="primary" onClick={() => (close(), toast.success('Đã tạo rủi ro'))}>Tạo</BongButton></>}
      >
        <div className={L.col}>
          <BongField label="Tên rủi ro" required><BongInput placeholder="Nhập tên rủi ro" data-autofocus /></BongField>
          <div className={L.grid}>
            <BongField label="Đơn vị"><BongTreeSelect value={unit} onChange={setUnit} nodes={orgTree} leafOnly /></BongField>
            <BongField label="Ngày phát hiện"><BongDatePicker value={date} onChange={setDate} /></BongField>
          </div>
          <BongField label="Mô tả"><BongTextarea rows={3} /></BongField>
        </div>
      </BongDialog>
      <BongDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Xoá rủi ro?"
        size="small"
        type="alert"
        footer={(close) => <><BongButton onClick={close}>Hủy</BongButton><BongButton appearance="danger" onClick={() => (close(), toast.success('Đã xoá'))}>Xoá</BongButton></>}
      >
        Rủi ro sẽ bị xoá vĩnh viễn cùng toàn bộ hành động khắc phục. Bạn không thể hoàn tác.
      </BongDialog>
    </>
  )
}

export function DrawerDemo() {
  const [end, setEnd] = useState(false)
  const [start, setStart] = useState(false)
  const [level, setLevel] = useState('high')
  const [owner, setOwner] = useState<string | null>(null)
  const [files, setFiles] = useState<UploadFile[]>([])
  const [units, setUnits] = useState<any>(['credit', 'it'])
  const [range, setRange] = useState<DateRange>([new Date(2026, 0, 1), new Date(2026, 11, 31)])
  const [lv, setLv] = useState(['high', 'critical'])
  return (
    <>
      <DocExample title="Từ phải / từ trái" code={'<BongDrawer open={open} onOpenChange={setOpen} title="Thêm rủi ro" size="small">…</BongDrawer>'}>
        <div className={L.row}><BongButton appearance="primary" onClick={() => setEnd(true)}>Mở Drawer phải</BongButton><BongButton onClick={() => setStart(true)}>Bộ lọc (trái)</BongButton></div>
      </DocExample>
      <BongDrawer open={end} onOpenChange={setEnd} title="Thêm rủi ro" size="small" footer={(close) => <><BongButton appearance="primary" onClick={() => (close(), toast.success('Đã thêm'))}>Lưu</BongButton><BongButton onClick={close}>Hủy</BongButton></>}>
        <div className={L.col}>
          <BongField label="Tên rủi ro" required><BongInput /></BongField>
          <BongField label="Mức độ"><BongRadioGroup value={level} onChange={setLevel} options={levelOptions} /></BongField>
          <BongField label="Người phụ trách"><BongSelect value={owner} onChange={setOwner} options={people} searchable /></BongField>
          <BongField label="Đính kèm"><BongFileUpload value={files} onChange={setFiles} variant="compact" upload={fakeUpload} /></BongField>
        </div>
      </BongDrawer>
      <BongDrawer open={start} onOpenChange={setStart} title="Bộ lọc" position="start" size="small" footer={(close) => <><BongButton appearance="primary" onClick={close}>Áp dụng</BongButton><BongButton onClick={close}>Xoá lọc</BongButton></>}>
        <div className={L.col}>
          <BongField label="Đơn vị"><BongTreeSelect value={units} onChange={setUnits} nodes={orgTree} multiple /></BongField>
          <BongField label="Kỳ"><BongDateRangePicker value={range} onChange={setRange} /></BongField>
          <BongField label="Mức độ"><BongSelect value={lv} onChange={setLv} options={levelOptions} multiple /></BongField>
        </div>
      </BongDrawer>
    </>
  )
}

export function TooltipDemo() {
  return (
    <DocExample title="Vị trí & kiểu" code={'<BongTooltip content="Cài đặt"><BongButton icon="settings" aria-label="Cài đặt" /></BongTooltip>'}>
      <div className={L.row}>
        {(['top', 'bottom', 'left', 'right'] as const).map((p) => (
          <BongTooltip key={p} content={`Tooltip ${p}`} placement={p}><BongButton appearance="outline">{p}</BongButton></BongTooltip>
        ))}
        <BongTooltip content="Kiểu inverted (nền tối)" appearance="inverted"><BongButton appearance="outline">Inverted</BongButton></BongTooltip>
      </div>
    </DocExample>
  )
}

const TOUR_STEPS: TourStep[] = [
  { title: 'Chào mừng đến BongUI 👋', content: 'Hướng dẫn nhanh giúp bạn làm quen giao diện. Dùng ← → để chuyển bước, Esc để thoát.' },
  { target: '[data-tour="search"]', title: 'Tìm trong tài liệu', content: 'Gõ tên component để mở nhanh trang tài liệu.', placement: 'bottom' },
  { target: '[data-tour="sidenav"]', title: 'Danh mục theo nhóm', content: 'Component được chia theo chức năng: Nhập liệu, Hiển thị dữ liệu, Phản hồi…', placement: 'right', padding: 0, radius: 0 },
  { target: '[data-tour="tour-demo"]', title: 'Thử ngay', content: 'Mỗi trang có ví dụ chạy được, hướng dẫn nên / không nên và bảng API.', placement: 'top' },
  { target: '[data-tour="me"]', title: 'Tài khoản', content: 'Trạng thái hiện diện và cài đặt cá nhân.', placement: 'bottom-end', radius: 999 },
]
export function TourDemo() {
  const [open, setOpen] = useState(false)
  const [appearance, setAppearance] = useState<'normal' | 'brand'>('normal')
  return (
    <>
      <DocExample title="Hướng dẫn từng bước" desc="Bấm để chạy tour qua chính trang tài liệu này." code={`const steps: TourStep[] = [
  { title: 'Chào mừng 👋', content: '…' },
  { target: '#search', title: 'Tìm kiếm', placement: 'bottom' },
]

<BongTour open={open} onOpenChange={setOpen} steps={steps} storageKey="onboarding-v1" autoStart />`}>
        <div className={L.row} data-tour="tour-demo">
          <BongButton appearance="primary" icon="flag" onClick={() => (setAppearance('normal'), setOpen(true))}>Bắt đầu tour</BongButton>
          <BongButton icon="star" onClick={() => (setAppearance('brand'), setOpen(true))}>Tour kiểu brand</BongButton>
        </div>
      </DocExample>
      <BongTour open={open} onOpenChange={setOpen} steps={TOUR_STEPS} appearance={appearance} onFinish={() => toast.success('Hoàn tất hướng dẫn')} />
    </>
  )
}

export function CardDemo() {
  return (
    <DocExample title="Các kiểu" bg="canvas" code={'<BongCard title="Rủi ro mới" subtitle="Tuần này" interactive onClick={open}>…</BongCard>'}>
      <div className={L.grid3}>
        <BongCard
          title="Rủi ro mới"
          subtitle="Tuần này"
          interactive
          onClick={() => toast.info('Card clicked')}
          media={<BongAvatar name="Rủi ro mới" color="brand" shape="square" size={40} />}
          actions={<BongButton appearance="transparent" icon="more" aria-label="Thêm" onClick={(e) => e.stopPropagation()} />}
        >
          <div className="text-700 font-semibold">12</div>
          <div className="text-fg-3">+3 so với tuần trước</div>
        </BongCard>
        <BongCard title="Outline" subtitle="appearance=outline" appearance="outline" footer={<><BongButton size="small" appearance="primary">Mở</BongButton><BongButton size="small">Bỏ qua</BongButton></>}>
          <p className={L.muted}>Nội dung card.</p>
        </BongCard>
        <BongCard title="Đang chọn" subtitle="selected" selected><p className={L.muted}>Card được chọn có viền brand.</p></BongCard>
      </div>
    </DocExample>
  )
}

export function DividerDemo() {
  return (
    <DocExample title="Ngang có chữ & dọc" code={'<BongDivider>Hoặc</BongDivider>'}>
      <BongDivider>Hoặc</BongDivider>
      <BongDivider align="start" appearance="brand">Thông tin bổ sung</BongDivider>
      <div className={`${L.row} h-6`}><span>Tín dụng</span><BongDivider vertical /><span>Vận hành</span><BongDivider vertical /><span>Thị trường</span></div>
    </DocExample>
  )
}
