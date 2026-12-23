import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BongBadge, BongButton, BongImage, BongImageCropper, BongImageGallery, BongImageGroup, BongMap, BongSegmented, BongSelect, BongVideo,
  compressImage, formatBytes, type ImageCropperHandle, type ImageResult, type LatLng, type MapHandle, type MapMarker, type MapView,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { ValueBox } from './shared'
import img1 from '../assets/img1.jpg'
import img2 from '../assets/img2.jpg'
import img3 from '../assets/img3.jpg'
import img4 from '../assets/img4.jpg'
import poster from '../assets/poster.jpg'
import sampleVideo from '../assets/sample.mp4'

const PHOTOS = [
  { src: img1, alt: 'Hoàng hôn trên đồi', caption: 'Hiện trường 1 — chụp lúc 17:40' },
  { src: img2, alt: 'Đồi xanh buổi sáng', caption: 'Hiện trường 2 — khu vực kho' },
  { src: img3, alt: 'Đêm trăng', caption: 'Camera đêm — cổng phụ' },
  { src: img4, alt: 'Ảnh dọc bầu trời xanh', caption: 'Ảnh dọc — mặt tiền' },
]
/** Ảnh 1×1 lỗi để minh hoạ trạng thái lỗi */
const BROKEN = 'data:image/png;base64,AAAA'
/** Ảnh mờ siêu nhỏ (tự sinh) làm nền chờ */
const BLUR = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="2" fill="#f6a674"/><rect y="1.2" width="3" height=".8" fill="#6e3250"/></svg>')}`

// ═══════════════ Image
export function ImageDemo() {
  const [reload, setReload] = useState(0)
  const [slow, setSlow] = useState<string | null>(null)
  useEffect(() => {
    setSlow(null)
    if (!reload) return
    const id = setTimeout(() => setSlow(img1), 1500)
    return () => clearTimeout(id)
  }, [reload])
  return (
    <>
      <DocExample
        id="image-basic"
        title="Tỷ lệ khung, cách lấp đầy, bo góc, chú thích"
        desc="ratio giữ chỗ trước khi ảnh tải xong nên trang không bị nhảy. Ảnh tải lười (loading=lazy) khi sắp cuộn tới."
        code={'<BongImage src={url} alt="Hoàng hôn" ratio={4/3} caption="Hiện trường 1" />\n<BongImage src={url} alt="…" ratio={1} fit="contain" bordered />\n<BongImage src={url} alt="…" width={96} ratio={1} radius="circular" />'}
      >
        <div className="grid grid-cols-4 items-start gap-4">
          <BongImage src={img1} alt="Hoàng hôn trên đồi" ratio={4 / 3} caption="cover (mặc định)" />
          <BongImage src={img4} alt="Ảnh dọc bầu trời xanh" ratio={4 / 3} fit="contain" bordered caption='fit="contain"' />
          <BongImage src={img2} alt="Đồi xanh" ratio={4 / 3} radius="large" shadow caption='radius="large" shadow' />
          <div className="flex flex-col items-start gap-1.5">
            <BongImage src={img3} alt="Đêm trăng" width={96} ratio={1} radius="circular" />
            <span className="text-200 text-fg-3">radius="circular"</span>
          </div>
        </div>
      </DocExample>

      <DocExample
        id="image-states"
        title="Đang tải · ảnh lỗi · ảnh thay thế · nền mờ"
        desc="Lỗi mặc định hiện icon + nút Thử lại. fallback nhận URL ảnh thay thế hoặc nội dung tuỳ ý. placeholder='blur' dùng ảnh siêu nhỏ làm nền khi chờ."
        code={'<BongImage src={url} alt="…" ratio={4/3} />                         // khung chờ nhấp nháy\n<BongImage src={broken} alt="Ảnh hồ sơ" ratio={4/3} />               // lỗi + Thử lại\n<BongImage src={broken} fallback="/no-photo.png" alt="…" ratio={4/3} />\n<BongImage src={url} placeholder="blur" blurSrc={tinyDataUrl} alt="…" />'}
      >
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-4 items-start gap-4">
            <BongImage src={slow} alt="Ảnh đang tải" ratio={4 / 3} caption="Đang tải (src chưa có)" />
            <BongImage src={BROKEN} alt="Ảnh hồ sơ" ratio={4 / 3} caption="Lỗi — có nút Thử lại" />
            <BongImage src={BROKEN} fallback={img2} alt="Ảnh có ảnh thay thế" ratio={4 / 3} caption="fallback = URL thay thế" />
            <BongImage key={'b' + reload} src={img1} placeholder="blur" blurSrc={BLUR} alt="Ảnh có nền mờ" ratio={4 / 3} caption='placeholder="blur"' />
          </div>
          <div><BongButton size="small" icon="refresh" onClick={() => setReload((r) => r + 1)}>Tải lại (ảnh đầu về sau 1,5 giây)</BongButton></div>
        </div>
      </DocExample>

      <DocExample
        id="image-preview"
        title="Xem phóng to · nhóm ảnh"
        desc="preview mở trình xem toàn màn hình: cuộn / chụm / nhấp đúp để phóng, kéo để di chuyển, xoay, lật, tải xuống. Bọc trong BongImageGroup để chuyển qua lại giữa các ảnh (← →, vuốt, dải thumbnail)."
        code={'<BongImageGroup>\n  {photos.map((p) => <BongImage key={p.src} preview src={p.src} alt={p.alt} caption={p.caption} ratio={4/3} />)}\n</BongImageGroup>\n\n// ảnh nhỏ, mở ảnh gốc độ phân giải cao\n<BongImage src={thumbUrl} preview={{ src: fullUrl, fileName: "hien-truong.jpg" }} alt="…" />'}
      >
        <BongImageGroup>
          <div className="grid grid-cols-4 items-start gap-3">
            {PHOTOS.map((p) => <BongImage key={p.src} preview src={p.src} alt={p.alt} caption={p.caption} ratio={4 / 3} />)}
          </div>
        </BongImageGroup>
      </DocExample>

      <DocExample
        id="image-gallery"
        title="Lưới ảnh có “+n”"
        desc="BongImageGallery cho ảnh hiện trường, chứng từ đính kèm hồ sơ. layout='featured' cho ảnh đầu to gấp đôi; max giới hạn số ô, ô cuối ghi số ảnh còn lại."
        code={'<BongImageGallery images={photos} layout="featured" columns={4} max={5} />'}
      >
        <div className="grid grid-cols-2 gap-6">
          <BongImageGallery images={[...PHOTOS, ...PHOTOS.map((p) => ({ ...p, alt: p.alt + ' (2)' }))]} layout="featured" columns={4} max={5} />
          <BongImageGallery images={PHOTOS} columns={2} ratio={16 / 9} gap="medium" />
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ Cắt + nén ảnh
const ASPECTS = [
  { label: '1:1', value: '1' },
  { label: '4:3', value: '4/3' },
  { label: '16:9', value: '16/9' },
  { label: '3:4', value: '3/4' },
]
function useSampleFile(url: string, name: string) {
  const [f, setF] = useState<File | null>(null)
  useEffect(() => {
    fetch(url).then((r) => r.blob()).then((b) => setF(new File([b], name, { type: b.type || 'image/jpeg' }))).catch(() => {})
  }, [url, name])
  return f
}

export function ImageCropperDemo() {
  const cropper = useRef<ImageCropperHandle>(null)
  const sample = useSampleFile(img1, 'hoang-hon.jpg')
  const [file, setFile] = useState<File | null>(null)
  const [aspect, setAspect] = useState('1')
  const [shape, setShape] = useState<'rect' | 'circle'>('circle')
  const [out, setOut] = useState<ImageResult | null>(null)
  const pick = useRef<HTMLInputElement>(null)
  const src = file ?? sample
  useEffect(() => () => { if (out) URL.revokeObjectURL(out.url) }, [out])
  const ratio = aspect.includes('/') ? Number(aspect.split('/')[0]) / Number(aspect.split('/')[1]) : Number(aspect)

  return (
    <>
      <DocExample
        id="cropper-basic"
        title="Cắt ảnh đại diện / ảnh bìa"
        desc="Kéo để di chuyển, cuộn hoặc chụm để phóng, xoay 90° hoặc chỉnh góc ±45°, lật ngang. Khung tròn xuất PNG / WebP với góc trong suốt. Bàn phím: mũi tên di chuyển, + − phóng, R xoay, 0 đặt lại."
        code={'const ref = useRef<ImageCropperHandle>(null)\n\n<BongImageCropper ref={ref} src={file} aspect={1} shape="circle" />\n\nconst { blob, url, width, height } = await ref.current!.crop({ type: "image/webp", quality: 0.85, maxWidth: 512 })\nawait api.uploadAvatar(blob)'}
      >
        <div className="grid grid-cols-[1fr_220px] gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = '' }} />
              <BongButton icon="image" onClick={() => pick.current?.click()}>Chọn ảnh…</BongButton>
              <BongSegmented aria-label="Hình dạng khung" size="small" value={shape} onChange={(v) => { setShape(v); if (v === 'circle') setAspect('1') }} options={[{ label: 'Tròn', value: 'circle' }, { label: 'Chữ nhật', value: 'rect' }]} />
              <BongSegmented aria-label="Tỷ lệ khung" size="small" value={aspect} onChange={setAspect} options={ASPECTS.map((a) => ({ ...a, disabled: shape === 'circle' && a.value !== '1' }))} />
            </div>
            {src && <BongImageCropper ref={cropper} src={src} aspect={ratio} shape={shape} height={300} />}
            <div className="flex gap-2">
              <BongButton appearance="primary" icon="crop" onClick={async () => setOut(await cropper.current!.crop({ type: 'image/webp', quality: 0.85, maxWidth: 512 }))}>Cắt ảnh</BongButton>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="text-300 font-semibold">Kết quả</div>
            {out ? (
              <>
                <img src={out.url} alt="Ảnh sau khi cắt" className={shape === 'circle' ? 'w-40 rounded-full' : 'w-full rounded-md'} />
                <ValueBox label="Tệp xuất">{`${out.width}×${out.height} px · ${formatBytes(out.blob.size)} · ${out.type.split('/')[1]}`}</ValueBox>
                <BongButton size="small" icon="download" onClick={() => Object.assign(document.createElement('a'), { href: out.url, download: `anh-cat.${out.type.split('/')[1]}` }).click()}>Tải xuống</BongButton>
              </>
            ) : (
              <p className="m-0 text-300 text-fg-3">Bấm “Cắt ảnh” để xem kết quả.</p>
            )}
          </div>
        </div>
      </DocExample>
      <CompressDemo sample={sample} />
    </>
  )
}

function CompressDemo({ sample }: { sample: File | null }) {
  const [file, setFile] = useState<File | null>(null)
  const [maxW, setMaxW] = useState('480')
  const [type, setType] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp')
  const [quality, setQuality] = useState('0.7')
  const [res, setRes] = useState<(ImageResult & { ms: number }) | null>(null)
  const [orig, setOrig] = useState<{ w: number; h: number } | null>(null)
  const pick = useRef<HTMLInputElement>(null)
  const src = file ?? sample
  const srcUrl = useMemo(() => (src ? URL.createObjectURL(src) : null), [src])
  useEffect(() => () => { if (srcUrl) URL.revokeObjectURL(srcUrl) }, [srcUrl])
  useEffect(() => {
    if (!src) return
    let alive = true
    const t0 = performance.now()
    const img = new Image()
    const u = URL.createObjectURL(src)
    img.onload = () => (alive && setOrig({ w: img.naturalWidth, h: img.naturalHeight }), URL.revokeObjectURL(u))
    img.src = u
    compressImage(src, { maxWidth: Number(maxW), maxHeight: Number(maxW), type, quality: Number(quality), keepSmaller: false }).then((r) => {
      if (alive) setRes((old) => (old && URL.revokeObjectURL(old.url), { ...r, ms: Math.round(performance.now() - t0) }))
    })
    return () => { alive = false }
  }, [src, maxW, type, quality])
  const saved = src && res ? Math.round((1 - res.blob.size / src.size) * 100) : 0
  return (
    <DocExample
      id="compress"
      title="Nén / thu nhỏ trước khi tải lên"
      desc="compressImage chạy hoàn toàn trên trình duyệt (canvas): giới hạn kích thước, đổi định dạng, chỉnh chất lượng. Ảnh chụp điện thoại 4–8 MB thường còn 200–500 KB."
      code={'import { compressImage } from "@/bong-ui"\n\nconst { blob, width, height } = await compressImage(file, { maxWidth: 1920, type: "image/webp", quality: 0.8 })\nform.append("photo", blob, "photo.webp")'}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = '' }} />
          <BongButton icon="upload" onClick={() => pick.current?.click()}>Chọn ảnh để thử…</BongButton>
          <BongSelect inlineLabel="Cạnh dài tối đa" fit value={maxW} onChange={(v) => setMaxW(v as string)} options={['240', '480', '720', '1280', '1920'].map((v) => ({ label: `${v} px`, value: v }))} />
          <BongSelect inlineLabel="Định dạng" fit value={type} onChange={(v) => setType(v as typeof type)} options={[{ label: 'WebP', value: 'image/webp' }, { label: 'JPEG', value: 'image/jpeg' }, { label: 'PNG', value: 'image/png' }]} />
          <BongSelect inlineLabel="Chất lượng" fit disabled={type === 'image/png'} value={quality} onChange={(v) => setQuality(v as string)} options={['0.5', '0.7', '0.85', '0.95'].map((v) => ({ label: `${Math.round(Number(v) * 100)}%`, value: v }))} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="text-300 font-semibold">Gốc</div>
            {srcUrl && <BongImage src={srcUrl} alt="Ảnh gốc" ratio={3 / 2} fit="contain" bordered />}
            <span className="text-200 text-fg-3 tabular-nums">{src && orig ? `${orig.w}×${orig.h} px · ${formatBytes(src.size)}` : '…'}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-300 font-semibold">
              Sau khi nén
              {res && <BongBadge appearance="tint" color={saved > 0 ? 'success' : 'warning'} size="small">{saved > 0 ? `−${saved}%` : `+${-saved}%`}</BongBadge>}
            </div>
            {res && <BongImage key={res.url} src={res.url} alt="Ảnh sau khi nén" ratio={3 / 2} fit="contain" bordered />}
            <span className="text-200 text-fg-3 tabular-nums">{res ? `${res.width}×${res.height} px · ${formatBytes(res.blob.size)} · ${res.ms} ms` : '…'}</span>
          </div>
        </div>
      </div>
    </DocExample>
  )
}

// ═══════════════ Video
const VTT_VI = `data:text/vtt;charset=utf-8,${encodeURIComponent('WEBVTT\n\n00:00.500 --> 00:03.500\nGiới thiệu quy trình báo cáo sự cố\n\n00:04.000 --> 00:07.000\nBước 1: ghi nhận và chụp ảnh hiện trường\n\n00:07.500 --> 00:10.000\nBước 2: gửi phê duyệt trong 24 giờ\n')}`
const VTT_EN = `data:text/vtt;charset=utf-8,${encodeURIComponent('WEBVTT\n\n00:00.500 --> 00:03.500\nIncident reporting overview\n\n00:04.000 --> 00:07.000\nStep 1: record and photograph the scene\n\n00:07.500 --> 00:10.000\nStep 2: submit for approval within 24 hours\n')}`

export function VideoDemo() {
  const [t, setT] = useState(0)
  return (
    <>
      <DocExample
        id="video-basic"
        title="Video có phụ đề, chương, tốc độ"
        desc="Thanh tua hiện thời gian + tên chương khi rê chuột, phần đã tải, mốc chương. Phím: Space / K phát-dừng, ← → 5 giây, J L 10 giây, ↑ ↓ âm lượng, M tắt tiếng, F toàn màn hình, C phụ đề, 0–9 nhảy tới %."
        code={'<BongVideo\n  src="/media/huong-dan.mp4"\n  poster="/media/huong-dan.jpg"\n  title="Hướng dẫn báo cáo sự cố"\n  tracks={[{ src: "/media/vi.vtt", srclang: "vi", label: "Tiếng Việt", default: true }]}\n  chapters={[{ time: 0, title: "Giới thiệu" }, { time: 4, title: "Ghi nhận" }, { time: 7.5, title: "Phê duyệt" }]}\n  resumeKey="huong-dan"\n/>'}
      >
        <div className="grid grid-cols-[2fr_1fr] items-start gap-6">
          <BongVideo
            src={sampleVideo}
            poster={poster}
            title="Hướng dẫn báo cáo sự cố"
            tracks={[{ src: VTT_VI, srclang: 'vi', label: 'Tiếng Việt', default: true }, { src: VTT_EN, srclang: 'en', label: 'English' }]}
            chapters={[{ time: 0, title: 'Giới thiệu' }, { time: 4, title: 'Ghi nhận' }, { time: 7.5, title: 'Phê duyệt' }]}
            onTimeUpdate={(s) => setT(s)}
          />
          <div className="flex flex-col gap-3">
            <ValueBox label="onTimeUpdate">{t.toFixed(1)} giây</ValueBox>
            <p className="m-0 text-300 text-fg-3">resumeKey nhớ vị trí đang xem vào localStorage, lần sau mở lại tiếp từ đó — hợp cho video đào tạo dài.</p>
          </div>
        </div>
      </DocExample>
      <DocExample
        id="video-embed"
        title="YouTube / Vimeo"
        desc="Truyền link YouTube hoặc Vimeo là tự nhúng (youtube-nocookie). Mặc định chỉ hiện ảnh bìa, bấm phát mới tải iframe: trang nhẹ hơn và không có cookie bên thứ ba trước khi người dùng xem."
        code={'<BongVideo src="https://www.youtube.com/watch?v=aqz-KE-bpKQ" title="Big Buck Bunny" />\n<BongVideo src="https://vimeo.com/76979871" />\n<BongVideo src={url} embedFacade={false} />  // tải iframe ngay'}
      >
        <div className="grid grid-cols-3 items-start gap-4">
          <BongVideo src="https://www.youtube.com/watch?v=aqz-KE-bpKQ" title="Big Buck Bunny" />
          <BongVideo src={sampleVideo} poster={poster} ratio={4 / 3} radius="large" title="Tỷ lệ 4:3" />
          <BongVideo src={sampleVideo} poster={poster} ratio={1} muted loop title="Vuông, tắt tiếng, lặp" />
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ Map
type Branch = { id: string; name: string; pos: LatLng; level: 'low' | 'medium' | 'high' | 'critical'; incidents: number; loss: number }
const BRANCHES: Branch[] = [
  { id: 'hk', name: 'CN Hoàn Kiếm', pos: [21.0288, 105.8525], level: 'low', incidents: 2, loss: 120 },
  { id: 'bd', name: 'CN Ba Đình', pos: [21.034, 105.814], level: 'medium', incidents: 5, loss: 640 },
  { id: 'cg', name: 'CN Cầu Giấy', pos: [21.0362, 105.7906], level: 'high', incidents: 9, loss: 1850 },
  { id: 'dd', name: 'CN Đống Đa', pos: [21.018, 105.829], level: 'low', incidents: 1, loss: 40 },
  { id: 'hbt', name: 'CN Hai Bà Trưng', pos: [21.0059, 105.8573], level: 'medium', incidents: 4, loss: 380 },
  { id: 'lb', name: 'CN Long Biên', pos: [21.0475, 105.8887], level: 'critical', incidents: 14, loss: 4200 },
  { id: 'th', name: 'CN Tây Hồ', pos: [21.07, 105.819], level: 'low', incidents: 0, loss: 0 },
  { id: 'tx', name: 'CN Thanh Xuân', pos: [20.9937, 105.8143], level: 'high', incidents: 7, loss: 1320 },
  { id: 'hm', name: 'CN Hoàng Mai', pos: [20.9741, 105.8634], level: 'medium', incidents: 3, loss: 270 },
]
const LEVEL = { low: { color: 'success', text: 'Thấp' }, medium: { color: 'warning', text: 'Trung bình' }, high: { color: 'severe', text: 'Cao' }, critical: { color: 'danger', text: 'Nghiêm trọng' } } as const

const CITIES: [string, LatLng, number][] = [
  ['Hà Nội', [21.0285, 105.8542], 24], ['TP.HCM', [10.7769, 106.7009], 30], ['Đà Nẵng', [16.0544, 108.2022], 10], ['Hải Phòng', [20.8449, 106.6881], 8],
  ['Cần Thơ', [10.0452, 105.7469], 7], ['Nha Trang', [12.2388, 109.1967], 5], ['Huế', [16.4637, 107.5909], 4], ['Vinh', [18.6796, 105.6813], 4],
  ['Quy Nhơn', [13.782, 109.219], 3], ['Buôn Ma Thuột', [12.666, 108.038], 3], ['Hạ Long', [20.9599, 107.0425], 4], ['Thái Nguyên', [21.5942, 105.8482], 3],
]
/** Sinh điểm ổn định (không random theo lần render) quanh các thành phố */
const ATMS: MapMarker[] = CITIES.flatMap(([city, [lat, lng], n], ci) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 137.5 + ci * 31) * (Math.PI / 180)
    const r = 0.012 + ((i * 7 + ci * 3) % 11) * 0.006
    return { id: `${ci}-${i}`, position: [lat + Math.sin(a) * r, lng + Math.cos(a) * r] as LatLng, label: `ATM ${city} #${i + 1}`, icon: 'location', color: i % 9 === 0 ? 'danger' : 'brand' } satisfies MapMarker
  }),
)

const fmtM = (n: number) => `${n.toLocaleString('vi-VN')} triệu`

export function MapDemo() {
  const map = useRef<MapHandle>(null)
  const [sel, setSel] = useState<string | number | null>('lb')
  const [view, setView] = useState<MapView>({ center: [16.2, 106.5], zoom: 5 })
  const [clicked, setClicked] = useState<LatLng | null>(null)
  const branchMarkers: MapMarker[] = BRANCHES.map((b) => ({
    id: b.id,
    position: b.pos,
    label: `${b.name} — rủi ro ${LEVEL[b.level].text.toLowerCase()}`,
    color: LEVEL[b.level].color,
    text: String(b.incidents),
    content: (
      <div className="flex flex-col gap-2">
        <div className="text-400 font-semibold">{b.name}</div>
        <div className="flex items-center gap-2">
          <BongBadge appearance="tint" color={LEVEL[b.level].color} size="small">{LEVEL[b.level].text}</BongBadge>
          <span className="text-200 text-fg-3">Quý 4/2026</span>
        </div>
        <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-0.5 text-200">
          <dt className="text-fg-3">Sự cố</dt><dd className="m-0 text-end font-semibold tabular-nums">{b.incidents}</dd>
          <dt className="text-fg-3">Tổn thất</dt><dd className="m-0 text-end font-semibold tabular-nums">{fmtM(b.loss)}</dd>
        </dl>
        <BongButton size="small" appearance="outline" icon="open-external">Xem hồ sơ</BongButton>
      </div>
    ),
  }))
  return (
    <>
      <DocExample
        id="map-branches"
        title="Mạng lưới chi nhánh theo mức rủi ro"
        desc="Ghim có màu theo trạng thái, số trong ghim, popup nội dung tuỳ ý; fitMarkers tự phóng vừa mọi điểm. Kéo / cuộn / chụm để di chuyển, Tab qua các ghim, Enter mở popup, Esc đóng."
        code={'<BongMap\n  label="Chi nhánh Hà Nội"\n  fitMarkers\n  markers={branches.map((b) => ({ id: b.id, position: [b.lat, b.lng], label: b.name, color: "danger", text: String(b.incidents), content: <BranchCard b={b} /> }))}\n  selectedId={sel} onSelect={setSel}\n>\n  <Legend />\n</BongMap>'}
      >
        <BongMap label="Chi nhánh Hà Nội theo mức rủi ro" height={420} fitMarkers markers={branchMarkers} selectedId={sel} onSelect={setSel}>
          <div className="flex flex-col gap-1 rounded-md bg-surface/95 px-3 py-2 text-200 shadow-4">
            <span className="font-semibold">Mức rủi ro</span>
            {Object.values(LEVEL).map((l) => (
              <span key={l.text} className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: `var(--bong-${l.color})` }} />
                {l.text}
              </span>
            ))}
          </div>
        </BongMap>
      </DocExample>

      <DocExample
        id="map-cluster"
        title="Gom cụm nhiều điểm · điều khiển vị trí"
        desc="cluster gom các ghim gần nhau thành bong bóng có số đếm, bấm để phóng vào. Ví dụ điều khiển: center + zoom + onViewChange, flyTo qua ref."
        code={'const map = useRef<MapHandle>(null)\n<BongMap ref={map} cluster markers={atms} center={view.center} zoom={view.zoom} onViewChange={setView} controls={{ zoom: true, locate: true, reset: true }} />\nmap.current.flyTo([10.7769, 106.7009], 12)'}
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <BongButton size="small" icon="location" onClick={() => map.current?.flyTo([21.0285, 105.8542], 12)}>Hà Nội</BongButton>
            <BongButton size="small" icon="location" onClick={() => map.current?.flyTo([16.0544, 108.2022], 12)}>Đà Nẵng</BongButton>
            <BongButton size="small" icon="location" onClick={() => map.current?.flyTo([10.7769, 106.7009], 12)}>TP.HCM</BongButton>
            <BongButton size="small" appearance="subtle" icon="zoom-fit" onClick={() => map.current?.fitBounds(ATMS.map((m) => m.position))}>Cả nước</BongButton>
            <span className="ms-auto text-200 text-fg-3 tabular-nums">
              {view.center[0].toFixed(4)}, {view.center[1].toFixed(4)} · zoom {view.zoom.toFixed(1)} · {ATMS.length} điểm
            </span>
          </div>
          <BongMap ref={map} label="Mạng lưới ATM toàn quốc" height={460} cluster markers={ATMS} center={view.center} zoom={view.zoom} onViewChange={setView} controls={{ zoom: true, locate: true, reset: true }} />
        </div>
      </DocExample>

      <DocExample
        id="map-shapes"
        title="Vùng ảnh hưởng, khu vực, tuyến đường"
        desc="shapes vẽ circle (bán kính mét), polygon, polyline (nét liền / đứt). onMapClick trả toạ độ điểm bấm."
        code={'<BongMap\n  shapes={[\n    { type: "circle", center: [21.0475, 105.8887], radius: 1500, color: "danger" },\n    { type: "polygon", points: zone, color: "warning" },\n    { type: "polyline", points: route, color: "brand", dashed: true },\n  ]}\n  onMapClick={(p) => setClicked(p)}\n/>'}
      >
        <div className="flex flex-col gap-2">
          <BongMap
            label="Vùng ảnh hưởng sự cố Long Biên"
            height={380}
            defaultCenter={[21.035, 105.86]}
            defaultZoom={13}
            markers={[{ id: 'inc', position: [21.0475, 105.8887], label: 'Sự cố ngập — CN Long Biên', color: 'danger', icon: 'warning' }]}
            shapes={[
              { type: 'circle', center: [21.0475, 105.8887], radius: 1500, color: 'danger' },
              { type: 'polygon', points: [[21.04, 105.835], [21.045, 105.86], [21.028, 105.866], [21.022, 105.842]], color: 'warning', fillOpacity: 0.22 },
              { type: 'polyline', points: [[21.0288, 105.8525], [21.035, 105.861], [21.042, 105.874], [21.0475, 105.8887]], color: 'brand', dashed: true },
            ]}
            onMapClick={setClicked}
          />
          <ValueBox label="onMapClick">{clicked ? `${clicked[0].toFixed(5)}, ${clicked[1].toFixed(5)}` : 'Bấm vào bản đồ…'}</ValueBox>
        </div>
      </DocExample>
    </>
  )
}
