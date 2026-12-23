import { useState } from 'react'
import { BongBarChart, BongDonutChart, BongHeatmap, BongLineChart, BongSegmented, readableVND, toast } from '../../bong-ui'
import { DocExample } from '../DocExample'

const UNITS = ['Tín dụng', 'Bán lẻ', 'Vận hành', 'Công nghệ', 'Nguồn vốn', 'Pháp chế']
const MONTHS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']
const tỷ = (v: number) => readableVND(v)

export function BarChartDemo() {
  const [mode, setMode] = useState<'group' | 'stack' | 'h'>('group')
  return (
    <>
      <DocExample id="bar-demo" title="Rủi ro theo đơn vị và mức độ" desc="Đổi kiểu hiển thị; bấm chú giải để ẩn một mức độ (màu các mức còn lại không đổi). Nút “Bảng” chuyển sang dạng bảng." padded code={'<BongBarChart categories={units} series={[{ key: "high", name: "Cao", values: […] }, …]} stacked />'}>
        <BongSegmented aria-label="Kiểu" size="small" value={mode} onChange={setMode} options={[{ label: 'Nhóm', value: 'group' }, { label: 'Xếp chồng', value: 'stack' }, { label: 'Ngang', value: 'h' }]} />
        <BongBarChart
          title="Số rủi ro đang mở"
          description="Quý IV/2026"
          categories={UNITS}
          stacked={mode !== 'group'}
          horizontal={mode === 'h'}
          series={[
            { key: 'critical', name: 'Nghiêm trọng', values: [4, 1, 2, 3, 0, 1] },
            { key: 'high', name: 'Cao', values: [9, 5, 6, 4, 2, 1] },
            { key: 'medium', name: 'Trung bình', values: [14, 11, 8, 6, 5, 3] },
          ]}
          onBarClick={(c, s) => toast.info(`${c} · ${s}`, 'Mở danh sách lọc theo ô này')}
        />
      </DocExample>
      <DocExample title="1 chuỗi + đường hạn mức + giá trị đầu cột" padded code={'<BongBarChart series={[loss]} valueLabels reference={{ value: 5e9, label: "Hạn mức" }} format={readableVND} />'}>
        <BongBarChart
          title="Tổn thất theo đơn vị"
          categories={UNITS}
          series={[{ key: 'loss', name: 'Tổn thất', values: [6.2e9, 2.1e9, 3.4e9, 1.2e9, 0.8e9, 0.3e9] }]}
          valueLabels
          reference={{ value: 5e9, label: 'Hạn mức' }}
          format={tỷ}
          axisFormat={tỷ}
          height={260}
        />
      </DocExample>
    </>
  )
}

export function LineChartDemo() {
  return (
    <>
      <DocExample id="line-demo" title="KRI theo tháng" desc="Di chuột hoặc Tab rồi ← → để xem từng tháng. Tên chuỗi ghi ở cuối đường." padded code={'<BongLineChart categories={months} series={[…]} reference={{ value: 3, label: "Ngưỡng" }} format={(v) => v + "%"} />'}>
        <BongLineChart
          title="Tỷ lệ nợ xấu"
          description="% dư nợ, 2026"
          categories={MONTHS}
          series={[
            { key: 'sme', name: 'SME', values: [2.1, 2.3, 2.2, 2.6, 2.9, 3.1, 3.0, 3.4, 3.2, 3.5, 3.3, 3.6] },
            { key: 'retail', name: 'Bán lẻ', values: [1.6, 1.7, 1.7, 1.8, 1.9, 2.0, 2.2, 2.1, 2.3, 2.2, 2.4, 2.5] },
            { key: 'corp', name: 'Doanh nghiệp lớn', values: [1.1, 1.0, 1.2, 1.1, 1.3, 1.2, 1.2, null, 1.4, 1.3, 1.5, 1.4] },
          ]}
          reference={{ value: 3, label: 'Ngưỡng' }}
          format={(v) => `${v.toLocaleString('vi-VN')}%`}
        />
      </DocExample>
      <DocExample title="Vùng (area) — tổn thất luỹ kế" padded code={'<BongLineChart area series={[cum]} format={readableVND} />'}>
        <BongLineChart title="Tổn thất luỹ kế" categories={MONTHS} area series={[{ key: 'c', name: 'Luỹ kế', values: [0.4, 0.9, 1.1, 1.9, 2.4, 2.6, 3.5, 4.1, 4.3, 5.2, 5.6, 6.1].map((x) => x * 1e9) }]} format={tỷ} axisFormat={tỷ} height={240} />
      </DocExample>
      <DocExample id="line-stacked" title="Vùng xếp chồng (stacked)" desc="Đỉnh mỗi lớp là tổng dồn; tooltip hiện giá trị từng chuỗi và tổng Σ." padded code={'<BongLineChart stacked categories={months} series={[web, mobile, store]} />'}>
        <BongLineChart
          title="Lượt truy cập theo kênh"
          description="nghìn lượt, 2026"
          categories={MONTHS}
          stacked
          height={260}
          series={[
            { key: 'web', name: 'Web', values: [42, 45, 48, 47, 52, 58, 61, 60, 64, 70, 74, 80] },
            { key: 'app', name: 'Ứng dụng', values: [30, 34, 36, 41, 45, 50, 56, 59, 63, 67, 72, 78] },
            { key: 'store', name: 'Cửa hàng', values: [12, 12, 13, 12, 14, 15, 15, 16, 15, 17, 18, 19] },
          ]}
        />
      </DocExample>
    </>
  )
}

export function DonutDemo() {
  return (
    <DocExample id="donut-demo" title="Cơ cấu rủi ro theo loại" desc="10 loại → 7 lớn nhất + “Khác”. Hover hoặc Tab + ← → để xem %." padded code={'<BongDonutChart data={[{ key: "credit", name: "Tín dụng", value: 42 }, …]} centerLabel="Rủi ro" />'}>
      <div className="max-w-140">
        <BongDonutChart
          title="Rủi ro theo loại"
          centerLabel="rủi ro"
          data={[
            { key: 'credit', name: 'Tín dụng', value: 42 },
            { key: 'ops', name: 'Vận hành', value: 31 },
            { key: 'market', name: 'Thị trường', value: 18 },
            { key: 'liquidity', name: 'Thanh khoản', value: 11 },
            { key: 'it', name: 'Công nghệ', value: 9 },
            { key: 'legal', name: 'Pháp lý', value: 6 },
            { key: 'fraud', name: 'Gian lận', value: 5 },
            { key: 'reputation', name: 'Danh tiếng', value: 3 },
            { key: 'strategy', name: 'Chiến lược', value: 2 },
            { key: 'esg', name: 'ESG', value: 1 },
          ]}
        />
      </div>
    </DocExample>
  )
}

export function HeatmapDemo() {
  const seed = (r: number, c: number) => Math.round(Math.abs(Math.sin(r * 7.3 + c * 1.9)) * 14 + (r === 0 ? 6 : 0) + (c > 8 ? 3 : 0))
  return (
    <DocExample id="heat-demo" title="Sự cố theo đơn vị × tháng" desc="Tab rồi ← → ↑ ↓ để duyệt ô." padded code={'<BongHeatmap rows={units} columns={months} values={matrix} onCellClick={drill} />'}>
      <BongHeatmap title="Số sự cố vận hành" rows={UNITS} columns={MONTHS} values={UNITS.map((_, r) => MONTHS.map((__, c) => (r === 5 && c < 2 ? null : seed(r, c))))} onCellClick={(r, c) => toast.info(`${r} · ${c}`)} />
    </DocExample>
  )
}
