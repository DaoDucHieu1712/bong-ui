import { useState } from 'react'
import {
  BongButton, BongCheckbox, BongDatePicker, BongDateRangePicker, BongField, BongFileUpload, BongInput, BongMenu, BongRadioGroup,
  BongSelect, BongSpinButton, BongSwitch, BongTextarea, BongTooltip, BongTreeSelect, toast, type DateRange, type MenuItem, type UploadFile,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { deptOptions, fakeUpload, L, levelOptions, ORG_SELECT, orgTree, people, ValueBox } from './shared'

export const ROW_MENU: MenuItem[] = [
  { key: 'view', label: 'Xem chi tiết', icon: 'eye', shortcut: 'Enter' },
  { key: 'edit', label: 'Chỉnh sửa', icon: 'edit', shortcut: 'Ctrl+E' },
  { key: 'assign', label: 'Giao cho…', icon: 'person' },
  { key: 'd1', divider: true },
  { key: 'delete', label: 'Xoá', icon: 'delete', danger: true },
]

export function ButtonDemo() {
  return (
    <>
      <DocExample title="Kiểu hiển thị" desc="Chỉ một nút Primary trong mỗi vùng; Danger cho hành động phá huỷ." code={'<BongButton appearance="primary" icon="add">Tạo rủi ro</BongButton>'}>
        <div className={L.row}>
          <BongButton appearance="primary" icon="add" data-tour="create">Tạo rủi ro</BongButton>
          <BongButton>Secondary</BongButton>
          <BongButton appearance="outline">Outline</BongButton>
          <BongButton appearance="subtle" icon="filter">Subtle</BongButton>
          <BongButton appearance="transparent">Transparent</BongButton>
          <BongButton appearance="danger" icon="delete">Xoá</BongButton>
        </div>
      </DocExample>
      <DocExample title="Kích thước">
        <div className={L.row}><BongButton size="small" appearance="primary">Small</BongButton><BongButton appearance="primary">Medium</BongButton><BongButton size="large" appearance="primary">Large</BongButton></div>
      </DocExample>
      <DocExample title="Icon" desc="Nút chỉ có icon bắt buộc có aria-label và nên kèm Tooltip.">
        <div className={L.row}>
          <BongButton icon="download" iconPosition="after">Xuất Excel</BongButton>
          <BongTooltip content="Cài đặt"><BongButton icon="settings" aria-label="Cài đặt" /></BongTooltip>
          <BongTooltip content="Thêm thao tác"><BongButton appearance="subtle" icon="more" aria-label="Thêm" /></BongTooltip>
          <BongButton appearance="primary" shape="circular" icon="add" aria-label="Thêm" />
        </div>
      </DocExample>
      <DocExample title="Trạng thái">
        <div className={L.row}><BongButton appearance="primary" loading>Đang lưu</BongButton><BongButton loading>Đang tải</BongButton><BongButton disabled>Disabled</BongButton><BongButton appearance="primary" disabled>Disabled</BongButton></div>
      </DocExample>
      <DocExample title="Nhóm nút hộp thoại" desc="Primary đứng cuối (bên phải) theo chuẩn Windows / Outlook.">
        <div className={`${L.row} justify-end`}><BongButton>Hủy</BongButton><BongButton appearance="primary">Lưu thay đổi</BongButton></div>
      </DocExample>
    </>
  )
}

export function MenuDemo() {
  const [view, setView] = useState<MenuItem[]>([
    { key: 'h', header: true, label: 'Hiển thị cột' },
    { key: 'owner', label: 'Người phụ trách', checked: true },
    { key: 'loss', label: 'Tổn thất', checked: true },
    { key: 'due', label: 'Hạn xử lý', checked: false },
  ])
  return (
    <>
      <DocExample
        title="Menu cơ bản"
        desc="Truyền nút làm children (tự bật khi bấm) hoặc render-prop để gắn aria."
        code={`<BongMenu items={items} onSelect={onSelect}>
  {({ toggle, aria }) => <BongButton {...aria} onClick={toggle}>Thao tác</BongButton>}
</BongMenu>`}
      >
        <div className={L.row}>
          <BongMenu items={ROW_MENU} onSelect={(k) => toast.info('Đã chọn', k)}>
            {({ toggle, aria }) => <BongButton icon="chevron-down" iconPosition="after" {...aria} onClick={toggle}>Thao tác</BongButton>}
          </BongMenu>
          <BongMenu items={ROW_MENU} placement="bottom-end">
            {({ toggle, aria }) => <BongButton appearance="subtle" icon="more" aria-label="Thêm" {...aria} onClick={toggle} />}
          </BongMenu>
        </div>
      </DocExample>
      <DocExample title="Mục có dấu tích (persist)" desc="Giữ menu mở để bật/tắt nhiều tuỳ chọn liên tiếp.">
        <div>
          <BongMenu items={view} persist onSelect={(k) => setView((v) => v.map((it) => (it.key === k ? { ...it, checked: !it.checked } : it)))}>
            {({ toggle, aria }) => <BongButton appearance="subtle" icon="settings" {...aria} onClick={toggle}>Cột hiển thị</BongButton>}
          </BongMenu>
        </div>
      </DocExample>
    </>
  )
}

export function FieldDemo() {
  const [name, setName] = useState('Đào Đức Hiếu')
  const [email, setEmail] = useState('')
  const [pwd, setPwd] = useState('secret123')
  const [amount, setAmount] = useState<number | null>(1250000000)
  const [dept, setDept] = useState<string | null>('credit')
  const [date, setDate] = useState<Date | null>(new Date(2026, 11, 11))
  return (
    <>
      <DocExample title="Trạng thái kiểm tra" code={`<BongField label="Email" required error={errors.email} hint="Dùng email công ty">
  <BongInput value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
</BongField>`}>
        <div className={L.grid}>
          <BongField label="Họ tên" required hint="Hiển thị trên báo cáo"><BongInput value={name} onChange={setName} /></BongField>
          <BongField label="Email" required error={email && !email.includes('@') ? 'Nhập email dạng ten@cong-ty.vn' : !email ? 'Bắt buộc nhập email' : ''}><BongInput value={email} onChange={setEmail} type="email" placeholder="ten@cong-ty.vn" /></BongField>
          <BongField label="Mật khẩu" success="Mật khẩu đủ mạnh"><BongInput value={pwd} onChange={setPwd} type="password" /></BongField>
          <BongField label="Tổn thất ước tính" warning="Vượt ngưỡng cảnh báo 1 tỷ"><BongSpinButton value={amount} onChange={setAmount} step={1000000} suffix="₫" /></BongField>
        </div>
      </DocExample>
      <DocExample title="Nhãn ngang" desc="Form 2 cột dạng hồ sơ chi tiết.">
        <div className={L.col}>
          <BongField label="Mã rủi ro" orientation="horizontal" labelWidth="160px"><BongInput value="RR-1024" readOnly /></BongField>
          <BongField label="Đơn vị" orientation="horizontal" labelWidth="160px"><BongSelect value={dept} onChange={setDept} options={deptOptions} /></BongField>
          <BongField label="Ngày phát hiện" orientation="horizontal" labelWidth="160px"><BongDatePicker value={date} onChange={setDate} /></BongField>
        </div>
      </DocExample>
    </>
  )
}

export function InputDemo() {
  const [name, setName] = useState('Đào Đức Hiếu')
  const [pwd, setPwd] = useState('secret123')
  const [q, setQ] = useState('')
  return (
    <>
      <DocExample title="Cơ bản" code={'<BongInput value={name} onChange={setName} icon="person" clearable />'}>
        <div className={L.grid}>
          <BongInput aria-label="Họ tên" value={name} onChange={setName} icon="person" clearable />
          <BongInput aria-label="Tìm kiếm" value={q} onChange={setQ} icon="search" type="search" placeholder="Tìm kiếm…" clearable />
          <BongInput aria-label="Mật khẩu" value={pwd} onChange={setPwd} type="password" />
          <BongInput aria-label="Số tiền" placeholder="Có hậu tố" after={<span className="text-fg-3">VND</span>} />
        </div>
      </DocExample>
      <DocExample title="Kiểu viền">
        <div className={L.grid3}><BongInput placeholder="Outline (mặc định)" /><BongInput appearance="underline" placeholder="Underline" /><BongInput appearance="filled" placeholder="Filled" /></div>
      </DocExample>
      <DocExample title="Kích thước & trạng thái">
        <div className={L.grid3}><BongInput size="small" placeholder="Small" /><BongInput placeholder="Medium" /><BongInput size="large" placeholder="Large" /></div>
        <div className={L.grid3}><BongInput aria-label="Invalid" invalid value="Sai định dạng" /><BongInput aria-label="Disabled" disabled value="Disabled" /><BongInput aria-label="Readonly" readOnly value="Readonly" /></div>
      </DocExample>
    </>
  )
}

export function TextareaDemo() {
  const [note, setNote] = useState('Rủi ro phát sinh từ quy trình phê duyệt tín dụng chưa tách bạch vai trò.')
  return (
    <>
      <DocExample title="Tự giãn + đếm ký tự" code={'<BongTextarea value={note} onChange={setNote} autosize maxLength={500} />'}>
        <BongTextarea aria-label="Ghi chú" value={note} onChange={setNote} autosize maxLength={500} />
      </DocExample>
      <DocExample title="Trạng thái">
        <div className={L.grid}><BongTextarea aria-label="Filled" rows={2} placeholder="Filled" appearance="filled" /><BongTextarea aria-label="Disabled" rows={2} disabled value="Disabled" /></div>
      </DocExample>
    </>
  )
}

export function SpinDemo() {
  const [amount, setAmount] = useState<number | null>(1250000000)
  const [prob, setProb] = useState<number | null>(35)
  const [rate, setRate] = useState<number | null>(6.75)
  const [n1, setN1] = useState<number | null>(0)
  const [n2, setN2] = useState<number | null>(3)
  const [n3, setN3] = useState<number | null>(10)
  return (
    <>
    <DocExample
      id="spin-controls"
      title="Kiểu nút tăng/giảm"
      desc="controls = stacked (mặc định) · boxed (khối có đường kẻ) · split (− số +) · none. Giữ chuột trên nút để tăng/giảm liên tục."
      code={'<BongSpinButton controls="boxed" value={n} onChange={setN} />\n<BongSpinButton controls="split" value={n} onChange={setN} min={1} max={10} />'}
    >
      <div className={L.grid3}>
        <BongField label="Boxed"><BongSpinButton controls="boxed" value={n1} onChange={setN1} /></BongField>
        <BongField label="Split" hint="1 – 10"><BongSpinButton controls="split" value={n2} onChange={setN2} min={1} max={10} /></BongField>
        <BongField label="Stacked (mặc định)"><BongSpinButton value={n3} onChange={setN3} step={5} suffix="ngày" /></BongField>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <BongSpinButton controls="boxed" size="small" value={n1} onChange={setN1} aria-label="Boxed nhỏ" className="w-28" />
        <BongSpinButton controls="boxed" size="large" value={n1} onChange={setN1} aria-label="Boxed lớn" className="w-36" />
        <BongSpinButton controls="split" size="small" value={n2} onChange={setN2} min={1} max={10} aria-label="Split nhỏ" className="w-28" />
        <BongSpinButton controls="boxed" disabled value={0} aria-label="Đã khoá" className="w-28" />
      </div>
    </DocExample>
    <DocExample title="Tiền, phần trăm, thập phân" code={'<BongSpinButton value={loss} onChange={setLoss} step={1_000_000} min={0} suffix="₫" />'}>
      <div className={L.grid3}>
        <BongField label="Tổn thất (₫)"><BongSpinButton value={amount} onChange={setAmount} step={1000000} min={0} suffix="₫" /></BongField>
        <BongField label="Xác suất (%)" hint="0 – 100"><BongSpinButton value={prob} onChange={setProb} min={0} max={100} suffix="%" /></BongField>
        <BongField label="Lãi suất" hint="2 chữ số thập phân"><BongSpinButton value={rate} onChange={setRate} step={0.25} precision={2} suffix="%/năm" /></BongField>
      </div>
    </DocExample>
    </>
  )
}

const SELECT_TREE = `const options: SelectOption[] = [
  { label: 'Khối Tín dụng', value: 'credit', children: [
    { label: 'Phòng Tín dụng SME', value: 'c-sme' },
    { label: 'Phòng Thẩm định', value: 'c-appr' },
  ] },
  …
]

// chọn 1 phòng, hiện “Khối Tín dụng / Phòng Thẩm định”
<BongSelect value={unit} onChange={setUnit} options={options} leafOnly showPath />

// chọn nhiều: checkStrategy = parent | child | all
<BongSelect value={units} onChange={setUnits} options={options} multiple checkStrategy="parent" />`
export function SelectDemo() {
  const [dept, setDept] = useState<string | null>('credit')
  const [owner, setOwner] = useState<string | null>(null)
  const [depts, setDepts] = useState<string[]>(['credit', 'ops'])
  const [orgOne, setOrgOne] = useState<string | null>('c-appr')
  const [orgMany, setOrgMany] = useState<string[]>(['retail', 's-it-sec'])
  const [method, setMethod] = useState<string>('all')
  const [period, setPeriod] = useState<string>('q4')
  const [levels, setLevels] = useState<string[]>([])
  return (
    <>
      <DocExample
        id="select-inline"
        title="Nhãn trong ô (bộ lọc trên thanh công cụ)"
        desc="inlineLabel đặt nhãn trước giá trị, fit cho ô co theo nội dung. Trình đọc màn hình đọc “Cách thức: Tất cả”."
        code={'<BongSelect inlineLabel="Cách thức" fit value={method} onChange={setMethod} options={[\n  { label: "Tất cả", value: "all" }, …\n]} />'}
      >
        <div className="flex flex-wrap items-center gap-2">
          <BongSelect
            inlineLabel="Cách thức"
            fit
            value={method}
            onChange={(v) => setMethod(v as string)}
            options={[
              { label: 'Tất cả', value: 'all' },
              { label: 'Tự động', value: 'auto' },
              { label: 'Thủ công', value: 'manual' },
              { label: 'Định kỳ', value: 'scheduled' },
            ]}
          />
          <BongSelect
            inlineLabel="Kỳ"
            fit
            value={period}
            onChange={(v) => setPeriod(v as string)}
            options={[
              { label: 'Quý 4/2026', value: 'q4' },
              { label: 'Quý 3/2026', value: 'q3' },
              { label: 'Cả năm 2026', value: 'y2026' },
            ]}
          />
          <BongSelect
            inlineLabel="Mức độ"
            fit
            multiple
            clearable
            placeholder="Tất cả"
            value={levels}
            onChange={(v) => setLevels(v as string[])}
            options={['Thấp', 'Trung bình', 'Cao', 'Nghiêm trọng'].map((x) => ({ label: x, value: x }))}
          />
          <BongSelect inlineLabel="Cách thức" fit size="small" value={method} onChange={(v) => setMethod(v as string)} options={[{ label: 'Tất cả', value: 'all' }, { label: 'Tự động', value: 'auto' }]} />
        </div>
      </DocExample>
      <DocExample title="Có nhóm" code={'<BongSelect value={dept} onChange={setDept} options={options} clearable />'}>
        <div className={L.grid}><BongField label="Đơn vị"><BongSelect value={dept} onChange={setDept} options={deptOptions} clearable /></BongField></div>
      </DocExample>
      <DocExample title="Tìm kiếm không dấu" desc="Thử gõ “duc” hoặc “hoang”.">
        <div className={L.grid}><BongField label="Người phụ trách"><BongSelect value={owner} onChange={setOwner} options={people} searchable clearable placeholder="Tìm người…" /></BongField></div>
      </DocExample>
      <DocExample title="Chọn nhiều">
        <div className={L.grid}><BongField label="Đơn vị áp dụng"><BongSelect value={depts} onChange={setDepts} options={deptOptions} multiple searchable clearable /></BongField></div>
      </DocExample>
      <DocExample title="Dạng cây — option có children" desc="Chỉ cần thêm children vào option, Select tự chuyển sang cây: mở/đóng nhánh, tìm không dấu (thử “an ninh”), check cascade cha ↔ con." code={SELECT_TREE}>
        <div className={L.grid}>
          <BongField label="Phòng phụ trách (chọn 1, chỉ node lá)"><BongSelect value={orgOne} onChange={setOrgOne} options={ORG_SELECT} leafOnly showPath clearable /></BongField>
          <ValueBox label="value">{JSON.stringify(orgOne)}</ValueBox>
          <BongField label="Phạm vi áp dụng (chọn nhiều, gộp lên cha)"><BongSelect value={orgMany} onChange={setOrgMany} options={ORG_SELECT} multiple clearable /></BongField>
          <ValueBox label="value">{JSON.stringify(orgMany)}</ValueBox>
        </div>
      </DocExample>
    </>
  )
}

export function CheckboxDemo() {
  const [channels, setChannels] = useState<string[]>(['email'])
  const [agree, setAgree] = useState(true)
  const all = channels.length === 3
  return (
    <>
      <DocExample title="Nhóm checkbox + chọn tất cả" code={'<BongCheckbox checked={channels} value="email" label="Email" onChange={setChannels} />'}>
        <div className="flex flex-col">
          <BongCheckbox checked={all} indeterminate={channels.length > 0 && !all} label="Tất cả kênh" onChange={() => setChannels(all ? [] : ['email', 'sms', 'teams'])} />
          <div className="flex flex-col ps-6">
            <BongCheckbox checked={channels} value="email" label="Email" onChange={setChannels} />
            <BongCheckbox checked={channels} value="sms" label="SMS" onChange={setChannels} />
            <BongCheckbox checked={channels} value="teams" label="Microsoft Teams" onChange={setChannels} />
          </div>
        </div>
      </DocExample>
      <DocExample title="Trạng thái">
        <div className={L.row}><BongCheckbox checked label="Đã chọn" /><BongCheckbox checked={false} label="Chưa chọn" /><BongCheckbox checked disabled label="Disabled" /><BongCheckbox checked size="large" label="Large" /><BongCheckbox checked shape="circular" label="Circular" /></div>
      </DocExample>
      <DocExample title="Xác nhận">
        <BongCheckbox checked={agree} onChange={setAgree}>Tôi xác nhận thông tin rủi ro đã được kiểm tra bởi <b>Khối Quản trị rủi ro</b></BongCheckbox>
      </DocExample>
    </>
  )
}

export function RadioDemo() {
  const [level, setLevel] = useState<string>('high')
  return (
    <>
      <DocExample title="Dọc, có mô tả" code={'<BongRadioGroup value={level} onChange={setLevel} options={options} />'}><BongRadioGroup value={level} onChange={setLevel} options={levelOptions} /></DocExample>
      <DocExample title="Ngang"><BongRadioGroup value={level} onChange={setLevel} options={levelOptions.slice(0, 3)} layout="horizontal" /></DocExample>
    </>
  )
}

export function SwitchDemo() {
  const [notify, setNotify] = useState(true)
  const [auto, setAuto] = useState(false)
  return (
    <DocExample title="Cài đặt tức thì" code={'<BongSwitch checked={notify} onChange={setNotify} label="Nhận thông báo khi đến hạn" />'}>
      <div className="flex flex-col">
        <BongSwitch checked={notify} onChange={setNotify} label="Nhận thông báo khi đến hạn" />
        <BongSwitch checked={auto} onChange={setAuto} label="Tự động giao việc cho người phụ trách" />
        <BongSwitch checked={false} disabled label="Disabled" />
        <BongSwitch checked={notify} onChange={setNotify} label="Nhãn phía trên" labelPosition="above" />
      </div>
    </DocExample>
  )
}

export function DatePickerDemo() {
  const [date, setDate] = useState<Date | null>(new Date(2026, 11, 11))
  return (
    <>
      <DocExample title="Popover" code={'<BongDatePicker value={date} onChange={setDate} />'}>
        <div className={L.row}>
          <BongField label="Ngày phát hiện"><BongDatePicker value={date} onChange={setDate} /></BongField>
          <BongField label="Có giới hạn (≤ hôm nay)"><BongDatePicker value={date} onChange={setDate} maxDate={new Date()} /></BongField>
        </div>
      </DocExample>
      <DocExample title="Inline"><BongDatePicker value={date} onChange={setDate} inline /></DocExample>
    </>
  )
}

export function DateRangeDemo() {
  const [range, setRange] = useState<DateRange>([new Date(2026, 0, 1), new Date(2026, 11, 31)])
  return (
    <>
      <DocExample title="Popover có preset" code={'<BongDateRangePicker value={range} onChange={(v, preset) => { setRange(v); load(v) }} />'}>
        <BongField label="Kỳ báo cáo"><BongDateRangePicker value={range} onChange={setRange} /></BongField>
      </DocExample>
      <DocExample title="Inline"><BongDateRangePicker value={range} onChange={setRange} inline /></DocExample>
    </>
  )
}

export function TreeSelectDemo() {
  const [unit, setUnit] = useState<any>('credit-sme')
  const [units, setUnits] = useState<any>(['credit', 'it'])
  const [child, setChild] = useState<any>(['ops'])
  return (
    <>
      <DocExample title="Chọn một đơn vị" desc="leafOnly: chỉ chọn được phòng (node lá); showPath hiện đường dẫn." code={'<BongTreeSelect value={unit} onChange={setUnit} nodes={orgTree} leafOnly showPath clearable />'}>
        <div className={L.grid}><BongField label="Đơn vị phát hiện"><BongTreeSelect value={unit} onChange={setUnit} nodes={orgTree} leafOnly showPath clearable /></BongField></div>
      </DocExample>
      <DocExample title="Chọn nhiều — gộp lên cha (parent)" desc="Chọn đủ các phòng của một khối → chỉ trả về key của khối.">
        <div className={L.grid}>
          <BongField label="Phạm vi đánh giá"><BongTreeSelect value={units} onChange={setUnits} nodes={orgTree} multiple clearable /></BongField>
          <ValueBox label="value">{JSON.stringify(units)}</ValueBox>
        </div>
      </DocExample>
      <DocExample title="Chọn nhiều — chỉ node lá (child)">
        <div className={L.grid}>
          <BongField label="Phòng nhận báo cáo"><BongTreeSelect value={child} onChange={setChild} nodes={orgTree} multiple checkStrategy="child" maxLabels={3} /></BongField>
          <ValueBox label="value">{JSON.stringify(child)}</ValueBox>
        </div>
      </DocExample>
    </>
  )
}

const UPLOAD = `<BongFileUpload
  value={files}
  onChange={setFiles}
  accept=".pdf,.docx,.xlsx,image/*"
  maxSize={10 * 1024 * 1024}
  maxFiles={5}
  upload={uploadToServer}            // (file, onProgress) => Promise<url>
  onReject={(f, reason) => toast.warning(f.name, reason)}
/>`
export function UploadDemo() {
  const [files, setFiles] = useState<UploadFile[]>([
    { id: 'a', name: 'Bien-ban-danh-gia-rui-ro-Q4.pdf', size: 1_820_000, type: 'application/pdf', status: 'done', progress: 1 },
    { id: 'b', name: 'So-dang-ky-rui-ro-2026.xlsx', size: 356_000, type: 'application/vnd.ms-excel', status: 'error', error: 'Mất kết nối máy chủ' },
  ])
  const [files2, setFiles2] = useState<UploadFile[]>([])
  const onReject = (f: File, reason: string) => toast.warning(`Không thể thêm “${f.name}”`, reason)
  return (
    <>
      <DocExample title="Vùng kéo thả + tự tải lên" desc="Kéo tệp từ máy vào đây. Đặt tên tệp chứa “loi” để thử trường hợp lỗi." code={UPLOAD}>
        <BongFileUpload value={files} onChange={setFiles} accept=".pdf,.docx,.xlsx,image/*" maxSize={10 * 1024 * 1024} maxFiles={5} upload={fakeUpload} onReject={onReject} />
      </DocExample>
      <DocExample title="Dạng nút (trong form)">
        <div className={L.grid}>
          <BongField label="Chứng từ đính kèm" hint="Tối đa 3 tệp PDF"><BongFileUpload value={files2} onChange={setFiles2} variant="button" accept=".pdf" maxFiles={3} upload={fakeUpload} onReject={onReject} /></BongField>
          <BongField label="Disabled"><BongFileUpload disabled /></BongField>
        </div>
      </DocExample>
    </>
  )
}
