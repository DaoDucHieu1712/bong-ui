import { useState } from 'react'
import {
  BongButton, BongCheckboxGroup, BongColorPicker, BongCombobox, BongField, BongForm, BongGrid, BongInline, BongInput, BongMaskedInput,
  BongNumberInput, BongOtpInput, BongPasswordInput, BongRating, BongSearchBox, BongSegmented, BongSlider, BongStack, BongTagInput, BongTimePicker,
  BongStepper, readableVND, toast, useBongForm, type FormFieldSchema, type SelectOption,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { ValueBox, people } from './shared'

const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : Array.isArray(v) ? `[${v.map((x) => JSON.stringify(x)).join(', ')}]` : typeof v === 'string' ? `"${v}"` : String(v))
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((res, rej) => {
    const t = setTimeout(res, ms)
    signal?.addEventListener('abort', () => (clearTimeout(t), rej(new DOMException('Aborted', 'AbortError'))))
  })

// ═══════════════ Password
export function PasswordDemo() {
  const [p, setP] = useState('')
  return (
    <DocExample title="Đổi mật khẩu" code={'<BongField label="Mật khẩu mới" required>\n  <BongPasswordInput value={pw} onChange={setPw} showRules />\n</BongField>'}>
      <div className="max-w-100">
        <BongField label="Mật khẩu mới" required>
          <BongPasswordInput value={p} onChange={setP} showRules />
        </BongField>
      </div>
    </DocExample>
  )
}

// ═══════════════ SearchBox
export function SearchBoxDemo() {
  const [log, setLog] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')
  const hits = people.filter((x) => !q || x.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <DocExample id="search-demo" title="Tìm khi ngừng gõ (debounce 300ms)" desc="Gõ nhanh nhiều chữ chỉ gọi tìm 1 lần. Enter tìm ngay, Esc xoá." code={'<BongSearchBox onSearch={(q) => api.search(q)} loading={loading} />'}>
      <div className="flex flex-col gap-3 max-w-100">
        <BongSearchBox
          aria-label="Tìm nhân viên"
          placeholder="Tìm nhân viên"
          loading={loading}
          onSearch={async (x) => {
            setLog((l) => [`onSearch("${x}")`, ...l].slice(0, 4))
            setLoading(true)
            await wait(300)
            setQ(x)
            setLoading(false)
          }}
        />
        <div className="text-200 text-fg-3">{hits.length} kết quả: {hits.slice(0, 4).map((x) => x.label).join(', ')}{hits.length > 4 ? '…' : ''}</div>
        <ValueBox label="Lần gọi gần nhất">{log.join(' · ') || '—'}</ValueBox>
      </div>
    </DocExample>
  )
}

// ═══════════════ NumberInput
export function NumberInputDemo() {
  const [money, setMoney] = useState<number | null>(12_500_000_000)
  const [pct, setPct] = useState<number | null>(0.125)
  const [qty, setQty] = useState<number | null>(1250)
  return (
    <DocExample id="number-demo" title="Tiền VND · phần trăm · số lượng" desc="Thử gõ 5tr, 200k, 1,5tỷ vào ô tiền; gõ ở giữa số để thấy con trỏ không nhảy." code={'<BongNumberInput format="currency" value={loss} onChange={setLoss} min={0} />\n<BongNumberInput format="percent" value={rate} onChange={setRate} max={1} />  // lưu 0,125\n<BongNumberInput value={qty} onChange={setQty} step={10} />'}>
      <BongGrid columns={{ base: 1, md: 3 }} gap="l">
        <BongField label="Tổn thất ước tính" hint="Gõ tắt: 500k · 5tr · 1,5tỷ">
          <BongNumberInput format="currency" value={money} onChange={setMoney} min={0} aria-label="Tổn thất ước tính" />
        </BongField>
        <BongField label="Tỷ lệ nợ xấu" hint="Tối đa 100%">
          <BongNumberInput format="percent" value={pct} onChange={setPct} min={0} max={1} aria-label="Tỷ lệ nợ xấu" />
        </BongField>
        <BongField label="Số hồ sơ" hint="↑ ↓ tăng / giảm 10">
          <BongNumberInput value={qty} onChange={setQty} step={10} min={0} allowNegative={false} aria-label="Số hồ sơ" />
        </BongField>
      </BongGrid>
      <BongInline gap="l">
        <ValueBox label="value (tiền)">{show(money)}</ValueBox>
        <ValueBox label="value (%)">{show(pct)}</ValueBox>
        <ValueBox label="value (số)">{show(qty)}</ValueBox>
      </BongInline>
    </DocExample>
  )
}

// ═══════════════ MaskedInput
export function MaskedDemo() {
  const [v, setV] = useState({ phone: '', cccd: '', tax: '', plate: '' })
  const [done, setDone] = useState<Record<string, boolean>>({})
  const f = (k: keyof typeof v) => (raw: string, info: { complete: boolean }) => (setV((o) => ({ ...o, [k]: raw })), setDone((d) => ({ ...d, [k]: info.complete })))
  return (
    <DocExample id="mask-demo" title="Mẫu có sẵn cho Việt Nam" desc="Dán “091-234.5678” vào ô SĐT: ký tự thừa tự bị lọc. Giá trị trả về là chuỗi thô." code={'<BongMaskedInput mask="phoneVN" value={phone} onChange={(raw, { complete }) => setPhone(raw)} />\n<BongMaskedInput mask="000-aaa" … />   // mặt nạ tự định nghĩa'}>
      <BongGrid columns={{ base: 1, md: 2 }} gap="l">
        <BongField label="Số điện thoại" success={done.phone ? 'Đủ 10 số' : undefined}><BongMaskedInput mask="phoneVN" value={v.phone} onChange={f('phone')} icon="phone" /></BongField>
        <BongField label="Số CCCD" success={done.cccd ? 'Đủ 12 số' : undefined}><BongMaskedInput mask="cccd" value={v.cccd} onChange={f('cccd')} /></BongField>
        <BongField label="Mã số thuế" hint="10 số, chi nhánh thêm -xxx"><BongMaskedInput mask="taxCode" value={v.tax} onChange={f('tax')} /></BongField>
        <BongField label="Biển số xe" hint="Chữ tự viết hoa"><BongMaskedInput mask="plateVN" value={v.plate} onChange={f('plate')} /></BongField>
      </BongGrid>
      <ValueBox label="value (thô)">{JSON.stringify(v)}</ValueBox>
    </DocExample>
  )
}

// ═══════════════ OTP
export function OtpDemo() {
  const [code, setCode] = useState('')
  const [state, setState] = useState<'idle' | 'checking' | 'ok' | 'bad'>('idle')
  return (
    <DocExample id="otp-demo" title="Xác nhận giao dịch" desc="Mã đúng là 246810. Thử dán cả mã vào ô đầu." code={'<BongOtpInput value={code} onChange={setCode} onComplete={verify} groupSize={3} />'}>
      <BongField label="Mã OTP đã gửi tới 09** *** 678" error={state === 'bad' ? 'Mã không đúng, còn 2 lần thử' : undefined} success={state === 'ok' ? 'Xác thực thành công' : undefined}>
        <BongOtpInput
          value={code}
          groupSize={3}
          disabled={state === 'checking'}
          onChange={(c) => (setCode(c), setState('idle'))}
          onComplete={async (c) => {
            setState('checking')
            await wait(500)
            setState(c === '246810' ? 'ok' : 'bad')
          }}
        />
      </BongField>
      <BongInline>
        <BongButton size="small" appearance="transparent" onClick={() => (setCode(''), setState('idle'))}>Nhập lại</BongButton>
        <span className="text-200 text-fg-3">{state === 'checking' ? 'Đang kiểm tra…' : ''}</span>
      </BongInline>
    </DocExample>
  )
}

// ═══════════════ Combobox
const CUSTOMERS = ['Công ty CP Thép Hoà Phát', 'Tập đoàn Vingroup', 'Công ty CP Sữa Việt Nam', 'Ngân hàng TMCP Ngoại thương', 'Công ty CP FPT', 'Tổng công ty Viettel', 'Công ty CP Hàng không Vietjet', 'Công ty CP Masan', 'Tập đoàn Xăng dầu Việt Nam', 'Công ty CP Thế giới Di động', 'Công ty CP Đầu tư Thế giới Di động', 'Công ty TNHH LG CNS Việt Nam']
export function ComboboxDemo() {
  const [owner, setOwner] = useState('')
  const [cust, setCust] = useState('')
  const [picked, setPicked] = useState<SelectOption | null>(null)
  const [tag, setTag] = useState('')
  const [tags, setTags] = useState<SelectOption[]>(['Tín dụng', 'Vận hành', 'Thị trường', 'Thanh khoản'].map((x) => ({ label: x, value: x })))
  const [calls, setCalls] = useState(0)
  return (
    <>
      <DocExample title="Danh sách cố định — lọc không dấu" code={'<BongCombobox value={owner} onChange={setOwner} options={people} />'}>
        <div className="max-w-100">
          <BongField label="Người phụ trách" hint="Gõ “duc” để tìm “Đức”">
            <BongCombobox value={owner} onChange={setOwner} options={people.map((p) => ({ label: p.label, value: p.value }))} placeholder="Tìm nhân viên" />
          </BongField>
        </div>
      </DocExample>
      <DocExample id="combo-async" title="Tải từ server — debounce + huỷ request cũ" desc="Gõ liên tục: chỉ request cuối được dùng." code={"<BongCombobox\n  options={async (q, signal) => (await fetch(`/api/customers?q=${q}`, { signal })).json()}\n  onSelect={setCustomer}\n  freeSolo={false}\n/>"}>
        <div className="max-w-100">
          <BongField label="Khách hàng" hint={`Đã gọi server ${calls} lần · freeSolo=false: rời ô mà chưa chọn sẽ trả lại giá trị cũ`}>
            <BongCombobox
              value={cust}
              onChange={setCust}
              onSelect={setPicked}
              freeSolo={false}
              placeholder="Nhập tên khách hàng"
              options={async (q, signal) => {
                setCalls((c) => c + 1)
                await wait(450, signal)
                const n = q.toLowerCase()
                return CUSTOMERS.filter((c) => c.toLowerCase().includes(n)).map((c, i) => ({ label: c, value: `KH${1000 + i}`, description: `MST 0100${i}23456` }))
              }}
            />
          </BongField>
        </div>
        <ValueBox label="onSelect">{picked ? `${picked.value} · ${picked.label}` : '—'}</ValueBox>
      </DocExample>
      <DocExample title="Cho phép thêm mục mới" code={'<BongCombobox options={tags} onCreate={(t) => setTags([...tags, { label: t, value: t }])} />'}>
        <div className="max-w-100">
          <BongField label="Loại rủi ro">
            <BongCombobox value={tag} onChange={setTag} options={tags} icon="tag" onCreate={(t) => (setTags((x) => [...x, { label: t, value: t }]), toast.success('Đã thêm loại', t))} placeholder="Chọn hoặc nhập loại mới" />
          </BongField>
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ TagInput
export function TagInputDemo() {
  const [emails, setEmails] = useState(['an.nguyen@lgcns.com', 'binh.tran@lgcns.com'])
  const [err, setErr] = useState<string>()
  const [kw, setKw] = useState<string[]>([])
  return (
    <>
      <DocExample id="tag-email" title="Email nhận báo cáo — kiểm tra từng thẻ, tối đa 6" desc="Dán “a@x.vn, b@x.vn; c” → thẻ hợp lệ được thêm, thẻ sai giữ lại để sửa. Backspace 2 lần xoá thẻ cuối." code={"<BongTagInput value={emails} onChange={setEmails} max={6}\n  validate={(t) => /^\\S+@\\S+\\.\\S+$/.test(t) || 'Email không hợp lệ'}\n  onReject={(t, reason) => setError(`${t}: ${reason}`)} />"}>
        <BongField label="Người nhận" error={err} hint="Enter hoặc dấu phẩy để thêm">
          <BongTagInput value={emails} onChange={(v) => (setEmails(v), setErr(undefined))} max={6} validate={(t) => /^\S+@\S+\.\S+$/.test(t) || 'Email không hợp lệ'} onReject={(t, r) => setErr(`“${t}”: ${r}`)} placeholder="Nhập email" />
        </BongField>
      </DocExample>
      <DocExample title="Từ khoá có gợi ý" code={'<BongTagInput value={kw} onChange={setKw} suggestions={["Tín dụng", "Vận hành", …]} />'}>
        <BongField label="Từ khoá">
          <BongTagInput value={kw} onChange={setKw} suggestions={['Tín dụng', 'Vận hành', 'Thị trường', 'Thanh khoản', 'Gian lận', 'Pháp lý', 'Công nghệ', 'Danh tiếng']} placeholder="Gõ để xem gợi ý" />
        </BongField>
      </DocExample>
    </>
  )
}

// ═══════════════ TimePicker
export function TimePickerDemo() {
  const [a, setA] = useState<string | null>('09:30')
  const [b, setB] = useState<string | null>(null)
  return (
    <DocExample id="time-demo" title="Gõ tự nhiên hoặc chọn" desc="Thử gõ: 930 · 14h15 · 21 · 3pm rồi Tab." code={'<BongTimePicker value={t} onChange={setT} step={15} min="08:00" max="18:00" />'}>
      <BongGrid columns={{ base: 1, md: 2 }} gap="l">
        <BongField label="Giờ họp (8:00–18:00, bước 15′)"><BongTimePicker value={a} onChange={setA} step={15} min="08:00" max="18:00" aria-label="Giờ họp" /></BongField>
        <BongField label="Giờ chạy job (12 giờ)"><BongTimePicker value={b} onChange={setB} hour12 aria-label="Giờ chạy job" /></BongField>
      </BongGrid>
      <BongInline gap="l"><ValueBox label="Giờ họp">{show(a)}</ValueBox><ValueBox label="Giờ chạy job">{show(b)}</ValueBox></BongInline>
    </DocExample>
  )
}

// ═══════════════ CheckboxGroup
const CHANNELS = [
  { label: 'Email', value: 'email', description: 'Gửi tới hộp thư công ty' },
  { label: 'SMS', value: 'sms', description: 'Chỉ rủi ro nghiêm trọng' },
  { label: 'Thông báo trong ứng dụng', value: 'app' },
  { label: 'Microsoft Teams', value: 'teams' },
  { label: 'Zalo OA', value: 'zalo', disabled: true, description: 'Chưa kích hoạt' },
]
export function CheckboxGroupDemo() {
  const [ch, setCh] = useState<(string | number)[]>(['email'])
  const [units, setUnits] = useState<(string | number)[]>([])
  return (
    <>
      <DocExample id="cbg-demo" title="Chọn tất cả (nửa chọn)" code={'<BongCheckboxGroup value={channels} onChange={setChannels} options={…} selectAll />'}>
        <BongField label="Kênh nhận cảnh báo">
          <BongCheckboxGroup value={ch} onChange={setCh} options={CHANNELS} selectAll aria-label="Kênh nhận cảnh báo" />
        </BongField>
        <ValueBox label="value">{show(ch)}</ValueBox>
      </DocExample>
      <DocExample title="Lưới 3 cột, tối đa 3 mục" code={'<BongCheckboxGroup layout={3} max={3} … />'}>
        <BongField label="Đơn vị so sánh">
          <BongCheckboxGroup value={units} onChange={setUnits} layout={3} max={3} aria-label="Đơn vị so sánh" options={['Tín dụng', 'Bán lẻ', 'Vận hành', 'Công nghệ', 'Nguồn vốn', 'Pháp chế'].map((x) => ({ label: x, value: x }))} />
        </BongField>
      </DocExample>
    </>
  )
}

// ═══════════════ Segmented
export function SegmentedDemo() {
  const [period, setPeriod] = useState('month')
  const [view, setView] = useState('table')
  return (
    <DocExample id="seg-demo" title="Kỳ báo cáo · chế độ xem" code={'<BongSegmented aria-label="Kỳ" value={period} onChange={setPeriod} options={[{ label: "Ngày", value: "day" }, …]} />'}>
      <BongInline gap="l">
        <BongSegmented aria-label="Kỳ báo cáo" value={period} onChange={setPeriod} options={[{ label: 'Ngày', value: 'day' }, { label: 'Tuần', value: 'week' }, { label: 'Tháng', value: 'month' }, { label: 'Quý', value: 'quarter' }, { label: 'Năm', value: 'year', disabled: true }]} />
        <BongSegmented aria-label="Chế độ xem" size="small" value={view} onChange={setView} options={[{ value: 'table', icon: 'layout-stack', 'aria-label': 'Bảng' }, { value: 'grid', icon: 'layout-grid', 'aria-label': 'Thẻ' }, { value: 'chart', icon: 'data-bar', 'aria-label': 'Biểu đồ' }]} />
      </BongInline>
      <div className="max-w-100"><BongSegmented block aria-label="Phạm vi" value="unit" options={[{ label: 'Của tôi', value: 'me' }, { label: 'Đơn vị', value: 'unit' }, { label: 'Toàn hàng', value: 'all' }]} /></div>
      <ValueBox label="Kỳ · chế độ xem">{period} · {view}</ValueBox>
    </DocExample>
  )
}

// ═══════════════ Slider
export function SliderDemo() {
  const [t, setT] = useState(15)
  const [r, setR] = useState<[number, number]>([5, 15])
  const [money, setMoney] = useState<[number, number]>([500_000_000, 5_000_000_000])
  const [committed, setCommitted] = useState('')
  return (
    <DocExample id="slider-demo" title="Ngưỡng · khoảng điểm · khoảng tiền" desc="Kéo, bấm vào thanh, hoặc Tab rồi ← → / PageUp / Home / End." code={'<BongSlider aria-label="Ngưỡng" value={t} onChange={setT} min={1} max={25} marks />\n<BongSlider value={[from, to]} onChange={setRange} onChangeEnd={reload} />'}>
      <BongStack gap="xl">
        <BongField label={`Ngưỡng cảnh báo: điểm ≥ ${t}`}>
          <BongSlider aria-label="Ngưỡng cảnh báo" value={t} onChange={setT} min={1} max={25} marks={[{ value: 1, label: '1' }, { value: 5, label: 'Thấp' }, { value: 10, label: 'TB' }, { value: 15, label: 'Cao' }, { value: 25, label: '25' }]} />
        </BongField>
        <BongField label={`Lọc theo điểm rủi ro: ${r[0]}–${r[1]}`}>
          <BongSlider aria-label="Điểm rủi ro" value={r} onChange={setR} min={1} max={25} showValue="always" onChangeEnd={(v) => setCommitted(`onChangeEnd → [${v}]`)} />
        </BongField>
        <BongField label={`Tổn thất: ${readableVND(money[0])} – ${readableVND(money[1])}`}>
          <BongSlider aria-label="Tổn thất" value={money} onChange={setMoney} min={0} max={10_000_000_000} step={100_000_000} format={(v) => readableVND(v)} />
        </BongField>
      </BongStack>
      <ValueBox label="Gọi API khi thả chuột">{committed || '—'}</ValueBox>
    </DocExample>
  )
}

// ═══════════════ Rating
export function RatingDemo() {
  const [a, setA] = useState<number | null>(3)
  const [b, setB] = useState<number | null>(3.5)
  return (
    <DocExample id="rating-demo" title="Mức độ có nhãn · nửa sao · chỉ đọc" code={'<BongRating value={v} onChange={setV} labels={["Rất thấp", "Thấp", "Trung bình", "Cao", "Rất cao"]} />'}>
      <BongField label="Khả năng xảy ra">
        <BongRating aria-label="Khả năng xảy ra" value={a} onChange={setA} color="brand" size="large" labels={['Rất thấp', 'Thấp', 'Trung bình', 'Cao', 'Rất cao']} />
      </BongField>
      <BongField label="Mức hài lòng (nửa sao)"><BongRating aria-label="Mức hài lòng" value={b} onChange={setB} allowHalf /></BongField>
      <BongInline gap="s"><span className="text-200 text-fg-3">Chỉ đọc:</span><BongRating readOnly value={4.5} aria-label="Điểm trung bình" size="small" /> <span className="text-200 text-fg-3">4,5 (128 đánh giá)</span></BongInline>
      <ValueBox label="value">{show(a)} · {show(b)}</ValueBox>
    </DocExample>
  )
}

// ═══════════════ ColorPicker
export function ColorPickerDemo() {
  const [c, setC] = useState<string | null>('#0f6cbd')
  const [d, setD] = useState<string | null>('#c50f1f')
  return (
    <>
      <DocExample id="color-demo" title="Nút mở bảng chọn" code={'<BongColorPicker value={color} onChange={setColor} />'}>
        <BongInline gap="l">
          <BongField label="Màu nhãn"><BongColorPicker value={c} onChange={setC} aria-label="Màu nhãn" /></BongField>
          <BongField label="Chỉ bảng màu hệ thống"><BongColorPicker value={d} onChange={setD} swatchesOnly aria-label="Màu mức rủi ro" /></BongField>
          <span className="rounded-full px-3 py-1 text-300 font-semibold text-white" style={{ background: c ?? undefined }}>Nhãn mẫu</span>
        </BongInline>
      </DocExample>
      <DocExample title="Hiện trực tiếp (inline)" code={'<BongColorPicker inline value={color} onChange={setColor} />'}>
        <BongColorPicker inline value={c} onChange={setC} />
      </DocExample>
    </>
  )
}

// ═══════════════ BongForm
const UNIT_OPTS = [
  { label: 'Khối Tín dụng', value: 'credit' },
  { label: 'Khối Bán lẻ', value: 'retail' },
  { label: 'Khối Vận hành', value: 'ops' },
  { label: 'Khối Công nghệ', value: 'it' },
]
const RISK_SCHEMA: FormFieldSchema[] = [
  { name: 's1', type: 'section', label: 'Thông tin chung', description: 'Mã rủi ro được kiểm tra trùng trên server (RR-1024 đã tồn tại).' },
  {
    name: 'code', type: 'masked', label: 'Mã rủi ro', required: true, props: { mask: 'aa-0000' }, hint: 'Dạng RR-1234',
    rules: [
      { type: 'minLength', value: 6, message: 'Mã gồm 2 chữ và 4 số' },
      { type: 'async', debounce: 400, validate: async (v, _vals, signal) => (await wait(500, signal), v === 'RR1024' ? 'Mã RR-1024 đã tồn tại' : undefined) },
    ],
  },
  { name: 'title', type: 'text', label: 'Tên rủi ro', required: true, rules: [{ type: 'minLength', value: 10 }, { type: 'maxLength', value: 120 }], placeholder: 'Mô tả ngắn gọn' },
  { name: 'unit', type: 'select', label: 'Đơn vị', required: true, options: UNIT_OPTS, placeholder: 'Chọn đơn vị' },
  { name: 'owner', type: 'combobox', label: 'Người phụ trách', required: true, options: people },
  { name: 'category', type: 'segmented', label: 'Loại', options: [{ label: 'Tín dụng', value: 'credit' }, { label: 'Vận hành', value: 'ops' }, { label: 'Thị trường', value: 'market' }] },
  { name: 'likelihood', type: 'rating', label: 'Khả năng xảy ra', required: true, props: { labels: ['Rất thấp', 'Thấp', 'Trung bình', 'Cao', 'Rất cao'], color: 'brand' } },
  { name: 'loss', type: 'currency', label: 'Tổn thất ước tính', rules: [{ type: 'min', value: 0 }, { type: 'max', value: 1e12, message: 'Vượt hạn mức khai báo (1.000 tỷ)' }] },
  { name: 'detected', type: 'date', label: 'Ngày phát hiện', required: true },
  { name: 'due', type: 'date', label: 'Hạn xử lý', required: true },
  { name: 'tags', type: 'tags', label: 'Email nhận báo cáo', rules: [{ type: 'maxItems', value: 5 }, { type: 'custom', validate: (v: string[]) => (v ?? []).every((x) => /^\S+@\S+\.\S+$/.test(x)) || 'Có email không hợp lệ' }], span: 'full' },
  { name: 'external', type: 'switch', label: 'Liên quan bên thứ ba', placeholder: 'Có đối tác / nhà cung cấp liên quan' },
  { name: 'vendor', type: 'text', label: 'Tên đối tác', required: true, visibleWhen: (v) => v.external },
  { name: 'vendorTax', type: 'masked', label: 'MST đối tác', rules: [{ type: 'taxCode' }], props: { mask: 'taxCode' }, visibleWhen: (v) => v.external },
  { name: 'description', type: 'textarea', label: 'Mô tả chi tiết', rules: [{ type: 'maxLength', value: 2000 }] },
  { name: 's2', type: 'section', label: 'Hành động khắc phục', description: 'Ít nhất 1 hành động. Dùng ↑ ↓ để đổi thứ tự ưu tiên.' },
  {
    name: 'actions', type: 'array', label: 'Hành động', minItems: 1, maxItems: 5, addLabel: 'Thêm hành động',
    newItem: () => ({ action: '', assignee: '', cost: null }),
    itemLabel: (i, it) => `Hành động ${i + 1}${it.action ? ` — ${it.action}` : ''}`,
    fields: [
      { name: 'action', type: 'text', label: 'Nội dung', required: true },
      { name: 'assignee', type: 'combobox', label: 'Người thực hiện', required: true, options: people },
      { name: 'cost', type: 'currency', label: 'Chi phí', rules: [{ type: 'min', value: 0 }] },
      { name: 'deadline', type: 'date', label: 'Hạn' },
    ],
  },
  { name: 'confirm', type: 'checkbox', label: 'Tôi xác nhận thông tin khai báo là chính xác', required: true, rules: [{ type: 'required', message: 'Cần xác nhận trước khi gửi' }], span: 'full' },
]
const RISK_INIT = { code: '', title: '', unit: null, owner: '', category: 'credit', likelihood: null, loss: null, detected: null, due: null, tags: [], external: false, vendor: '', vendorTax: '', description: '', actions: [{ action: '', assignee: '', cost: null }], confirm: false }

export function FormDemo() {
  const [sent, setSent] = useState<string>('')
  const [failServer, setFailServer] = useState(true)
  return (
    <>
      <DocExample
        id="form-risk"
        title="Khai báo rủi ro — đầy đủ tính năng"
        desc="Bấm Gửi ngay để thấy tổng hợp lỗi (bấm từng lỗi để nhảy tới ô). Bật “Liên quan bên thứ ba” → thêm 2 trường. Lần gửi hợp lệ đầu tiên server trả lỗi trùng tên để minh hoạ lỗi từ server."
        code={`const schema: FormFieldSchema[] = [
  { name: 'code', type: 'masked', label: 'Mã rủi ro', required: true, props: { mask: 'aa-0000' },
    rules: [{ type: 'async', validate: (v, _, signal) => api.checkCode(v, signal) }] },
  { name: 'loss', type: 'currency', label: 'Tổn thất ước tính', rules: [{ type: 'min', value: 0 }] },
  { name: 'external', type: 'switch', label: 'Liên quan bên thứ ba' },
  { name: 'vendor', type: 'text', label: 'Tên đối tác', required: true, visibleWhen: (v) => v.external },
  { name: 'actions', type: 'array', label: 'Hành động', minItems: 1, maxItems: 5,
    fields: [{ name: 'action', type: 'text', required: true }, …] },
]
<BongForm
  schema={schema}
  initialValues={init}
  validate={(v) => v.due && v.detected && v.due < v.detected ? { due: 'Hạn phải sau ngày phát hiện' } : undefined}
  onSubmit={async (v) => {
    const res = await api.save(v)
    if (res.conflict) return { errors: { title: 'Tên đã có trong sổ đăng ký' }, message: 'Không lưu được' }
  }}
/>`}
      >
        <BongInline gap="s" className="text-200">
          <label className="flex items-center gap-2"><input type="checkbox" checked={failServer} onChange={(e) => setFailServer(e.target.checked)} /> Server trả lỗi ở lần gửi hợp lệ đầu tiên</label>
        </BongInline>
        <BongForm
          schema={RISK_SCHEMA}
          initialValues={RISK_INIT}
          submitLabel="Gửi khai báo"
          validate={(v: any) => (v.due && v.detected && v.due < v.detected ? { due: 'Hạn xử lý phải sau ngày phát hiện' } : undefined)}
          onSubmit={async (v: any) => {
            await wait(700)
            if (failServer) {
              setFailServer(false)
              return { errors: { title: 'Tên rủi ro đã có trong sổ đăng ký (server)' }, message: 'Server từ chối: dữ liệu trùng' }
            }
            setSent(JSON.stringify({ ...v, actions: v.actions.length }, null, 0).slice(0, 220) + '…')
            toast.success('Đã gửi khai báo', `${v.code.slice(0, 2)}-${v.code.slice(2)} · ${v.title}`)
          }}
          actions={<BongButton appearance="transparent" onClick={() => toast.info('Đã lưu nháp')}>Lưu nháp</BongButton>}
        />
        {sent && <ValueBox label="Dữ liệu đã gửi">{sent}</ValueBox>}
      </DocExample>
      <DocExample
        title="Nhãn bên trái · 1 cột · kiểm tra khi gõ"
        code={'<BongForm labelPosition="left" columns={1} mode="change" schema={…} />'}
      >
        <div className="max-w-160">
          <BongForm
            labelPosition="left"
            columns={1}
            mode="change"
            submitLabel="Tạo tài khoản"
            resetLabel={false}
            warnOnLeave={false}
            initialValues={{ email: '', phone: '', password: '', confirm: '', cccd: '' }}
            onSubmit={async () => (await wait(400), void toast.success('Đã tạo tài khoản'))}
            schema={[
              { name: 'email', type: 'email', label: 'Email', required: true, rules: [{ type: 'email' }] },
              { name: 'phone', type: 'masked', label: 'Điện thoại', required: true, rules: [{ type: 'phoneVN' }], props: { mask: 'phoneVN' } },
              { name: 'cccd', type: 'masked', label: 'CCCD', rules: [{ type: 'cccd' }], props: { mask: 'cccd' } },
              { name: 'password', type: 'password', label: 'Mật khẩu', required: true, rules: [{ type: 'minLength', value: 8 }], props: { showRules: true } },
              { name: 'confirm', type: 'password', label: 'Nhập lại', required: true, rules: [{ type: 'match', field: 'password', message: 'Mật khẩu nhập lại không khớp' }], props: { showStrength: false } },
            ]}
          />
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ Quy tắc kiểm tra
export function ValidationDemo() {
  const RULES: [string, string, FormFieldSchema][] = [
    ['email', "[{ type: 'email' }]", { name: 'email', type: 'text', label: 'Email', rules: [{ type: 'email' }] }],
    ['phoneVN', "[{ type: 'phoneVN' }]", { name: 'phone', type: 'text', label: 'Điện thoại', rules: [{ type: 'phoneVN' }] }],
    ['cccd', "[{ type: 'cccd' }]", { name: 'cccd', type: 'text', label: 'CCCD', rules: [{ type: 'cccd' }] }],
    ['taxCode', "[{ type: 'taxCode' }]", { name: 'tax', type: 'text', label: 'MST', rules: [{ type: 'taxCode' }] }],
    ['min / max', "[{ type: 'min', value: 1 }, { type: 'max', value: 25 }]", { name: 'score', type: 'number', label: 'Điểm', rules: [{ type: 'min', value: 1 }, { type: 'max', value: 25 }] }],
    ['pattern', "[{ type: 'pattern', value: /^RR-\\d{4}$/, message: 'Dạng RR-1234' }]", { name: 'code', type: 'text', label: 'Mã', rules: [{ type: 'pattern', value: /^RR-\d{4}$/, message: 'Dạng RR-1234' }] }],
  ]
  return (
    <DocExample title="Thử từng quy tắc (kiểm tra khi gõ)" code={"rules: [{ type: 'phoneVN' }, { type: 'custom', validate: (v, values) => … }]"}>
      <BongForm
        mode="change"
        columns={{ base: 1, md: 2 }}
        warnOnLeave={false}
        resetLabel={false}
        submitLabel="Kiểm tra tất cả"
        initialValues={{ email: 'an@lgcns', phone: '0212345678', cccd: '0012', tax: '0100109106', score: 30, code: 'RR-12' }}
        onSubmit={() => void toast.success('Tất cả hợp lệ')}
        schema={RULES.map(([, , f]) => ({ ...f, hint: RULES.find((r) => r[2] === f)![1] }))}
      />
    </DocExample>
  )
}

// ═══════════════ useBongForm
export function FormHookDemo() {
  const form = useBongForm({
    initialValues: { from: '', to: '', amount: null as number | null, note: '' },
    rules: { from: [{ type: 'required' }], to: [{ type: 'required' }], amount: [{ type: 'required' }, { type: 'min', value: 1000 }] },
    labels: { from: 'Tài khoản nguồn', to: 'Tài khoản đích', amount: 'Số tiền' },
    validate: (v) => (v.from && v.from === v.to ? { to: 'Tài khoản đích phải khác tài khoản nguồn' } : undefined),
    onSubmit: async () => {
      await wait(500)
      toast.success('Đã tạo lệnh chuyển')
    },
  })
  const err = (n: string) => form.errors[n]
  return (
    <DocExample
      id="form-hook"
      title="Tự bố cục với useBongForm + bind()"
      code={`const form = useBongForm({ initialValues, rules, labels, validate, onSubmit })
<form onSubmit={form.submit}>
  <BongField label="Số tiền" error={form.errors.amount}>
    <BongNumberInput format="currency" {...form.bind('amount')} />
  </BongField>
  <BongButton type="submit" loading={form.submitting}>Chuyển</BongButton>
</form>`}
    >
      <form onSubmit={form.submit} noValidate className="flex max-w-120 flex-col gap-3">
        <BongGrid columns={2} gap="m">
          <BongField label="Tài khoản nguồn" required error={err('from')}><BongMaskedInput mask="bankAccount" {...form.bind('from')} onChange={(raw) => form.setValue('from', raw)} /></BongField>
          <BongField label="Tài khoản đích" required error={err('to')}><BongMaskedInput mask="bankAccount" {...form.bind('to')} onChange={(raw) => form.setValue('to', raw)} /></BongField>
        </BongGrid>
        <BongField label="Số tiền" required error={err('amount')}><span className="contents" onBlur={() => form.blur('amount')}><BongNumberInput format="currency" value={form.values.amount} onChange={(v) => form.setValue('amount', v)} /></span></BongField>
        <BongField label="Nội dung"><BongInput {...form.bind('note')} /></BongField>
        <BongInline>
          <BongButton type="submit" appearance="primary" loading={form.submitting}>Chuyển tiền</BongButton>
          <BongButton disabled={!form.dirty} onClick={() => form.reset()}>Làm lại</BongButton>
        </BongInline>
      </form>
      <ValueBox label="dirty · submitCount · errors">{String(form.dirty)} · {form.submitCount} · {JSON.stringify(form.errors)}</ValueBox>
    </DocExample>
  )
}

// ═══════════════ Wizard nhiều bước + nháp tự lưu
const WIZ_SCHEMA: FormFieldSchema[] = [
  { name: 'title', type: 'text', label: 'Tên rủi ro', required: true, span: 'full', rules: [{ type: 'minLength', value: 10 }] },
  { name: 'dept', type: 'select', label: 'Đơn vị', required: true, options: ['Khối Tín dụng', 'Khối Vận hành', 'Khối Công nghệ', 'Khối Ngân hàng bán lẻ'].map((x) => ({ label: x, value: x })) },
  { name: 'detected', type: 'date', label: 'Ngày phát hiện', required: true },
  { name: 'likelihood', type: 'rating', label: 'Khả năng xảy ra', required: true, props: { labels: ['Hiếm', 'Ít', 'Có thể', 'Nhiều khả năng', 'Gần như chắc chắn'] } },
  { name: 'impact', type: 'rating', label: 'Mức ảnh hưởng', required: true, props: { labels: ['Không đáng kể', 'Nhỏ', 'Trung bình', 'Lớn', 'Nghiêm trọng'] } },
  { name: 'loss', type: 'currency', label: 'Tổn thất ước tính', rules: [{ type: 'min', value: 0 }] },
  { name: 'plan', type: 'textarea', label: 'Kế hoạch xử lý', required: true, rules: [{ type: 'minLength', value: 20 }] },
  { name: 'owner', type: 'select', label: 'Người phụ trách', required: true, options: people },
  { name: 'due', type: 'date', label: 'Hạn xử lý', required: true },
]
export function WizardDemo() {
  const [k, setK] = useState(0)
  return (
    <DocExample
      id="form-wizard"
      title="Wizard 3 bước + tự lưu nháp"
      desc="“Tiếp tục” chỉ kiểm tra bước hiện tại. Gõ vài ô rồi bấm “Tải lại form” (giả lập đóng tab) → nháp được khôi phục. Gửi thành công sẽ xoá nháp."
      code={`<BongForm
  schema={schema}
  initialValues={init}
  draftKey="risk-new"
  steps={[
    { title: 'Thông tin', fields: ['title', 'dept', 'detected'] },
    { title: 'Đánh giá', fields: ['likelihood', 'impact', 'loss'] },
    { title: 'Xử lý', fields: ['plan', 'owner', 'due'] },
  ]}
  onSubmit={save}
/>`}
    >
      <div className="flex justify-end">
        <BongButton size="small" icon="refresh" onClick={() => setK((x) => x + 1)}>Tải lại form</BongButton>
      </div>
      <BongForm
        key={k}
        schema={WIZ_SCHEMA}
        initialValues={{ title: '', dept: null, detected: null, likelihood: 0, impact: 0, loss: null, plan: '', owner: null, due: null }}
        draftKey="docs-wizard"
        warnOnLeave={false}
        validate={(v: any) => (v.due && v.detected && v.due < v.detected ? { due: 'Hạn xử lý phải sau ngày phát hiện' } : undefined)}
        steps={[
          { title: 'Thông tin', description: 'Mô tả rủi ro', fields: ['title', 'dept', 'detected'] },
          { title: 'Đánh giá', description: 'Khả năng × ảnh hưởng', fields: ['likelihood', 'impact', 'loss'] },
          { title: 'Xử lý', description: 'Kế hoạch & hạn', fields: ['plan', 'owner', 'due'] },
        ]}
        onSubmit={async (v: any) => (await wait(500), void toast.success('Đã tạo rủi ro', v.title))}
      />
    </DocExample>
  )
}

export function StepperDemo() {
  const [cur, setCur] = useState(2)
  const steps = [{ title: 'Khởi tạo' }, { title: 'Thẩm định', description: 'Phòng QLRR' }, { title: 'Phê duyệt', description: 'Giám đốc khối' }, { title: 'Triển khai', optional: true }, { title: 'Đóng' }]
  return (
    <>
      <DocExample id="stepper-demo" title="Quy trình phê duyệt" desc="Bấm vào bước đã qua để quay lại." code={'<BongStepper steps={steps} current={step} onStepClick={setStep} />'}>
        <BongStepper steps={steps} current={cur} onStepClick={setCur} />
        <BongInline gap="s">
          <BongButton size="small" disabled={cur === 0} onClick={() => setCur(cur - 1)}>Quay lại</BongButton>
          <BongButton size="small" appearance="primary" disabled={cur === steps.length - 1} onClick={() => setCur(cur + 1)}>Tiếp</BongButton>
        </BongInline>
      </DocExample>
      <DocExample title="Dọc · bước có lỗi · nhỏ" code={'<BongStepper orientation="vertical" size="small" steps={[…, { title: "Hồ sơ", status: "error" }]} current={2} />'}>
        <BongStepper orientation="vertical" size="small" current={2} steps={[{ title: 'Thông tin chung' }, { title: 'Hồ sơ đính kèm', description: 'Thiếu 2 tài liệu', status: 'error' }, { title: 'Xác nhận' }, { title: 'Gửi duyệt' }]} />
      </DocExample>
    </>
  )
}
