import { useState, type ReactNode } from 'react'
import {
  BREAKPOINTS, SPACE, BongAppShell, BongAppShellNavToggle, BongAvatar, BongBadge, BongBreadcrumb, BongButton, BongCard, BongContainer, BongGrid, BongGridItem,
  BongInline, BongInput, BongNavItem, BongPageHeader, BongRadioGroup, BongSpacer, BongSplitPane, BongStack, BongSwitch, BongTabs, BongToolbar, BongToolbarDivider,
  BongToolbarGroup, BongTooltip, cx, toast, useBreakpoint, useResponsive, type Space,
} from '../../bong-ui'
import { DocExample } from '../DocExample'
import { RISKS, ValueBox, levelBadge, statusText, type Risk } from './shared'

/** Ô giữ chỗ có màu để thấy rõ bố cục */
const Box = ({ children, className, h }: { children?: ReactNode; className?: string; h?: number }) => (
  <div className={cx('grid place-items-center rounded border border-dashed border-brand/50 bg-brand-subtle px-3 text-200 font-semibold text-brand-fg', className)} style={{ minHeight: h ?? 40 }}>
    {children}
  </div>
)
const opts = <T extends string>(xs: readonly T[]) => xs.map((x) => ({ label: x, value: x }))

// ═══════════════ Hệ thống bố cục
export function LayoutSystemDemo() {
  const bp = useBreakpoint()
  const cols = useResponsive({ base: '1 cột', sm: '2 cột', md: '3 cột', lg: '4 cột' })
  const max = 2200
  return (
    <>
      <DocExample title="Thang khoảng cách" desc="11 mức theo Fluent 2. Truyền tên (gap='m') thay vì số để cả hệ thống cùng nhịp." code={"import { SPACE } from '@/bong-ui'\n<BongStack gap=\"m\">…</BongStack>   // 12px\n<BongInline gap=\"s\">…</BongInline>  // 8px"}>
        <div className="grid grid-cols-[72px_48px_1fr_auto] items-center gap-x-4 gap-y-1.5 text-200">
          {(Object.keys(SPACE) as Space[]).map((k) => (
            <div key={k} className="contents">
              <code className="font-mono font-semibold text-fg">{k}</code>
              <span className="text-end text-fg-3 tabular-nums">{SPACE[k]}px</span>
              <span className="h-3 rounded-sm bg-brand" style={{ width: SPACE[k] * 6 }} />
              <span className="text-fg-3">
                {{ s: 'trong nhóm control', m: 'giữa các field', l: 'giữa các khối', xxl: 'giữa vùng trang' }[k as string] ?? ''}
              </span>
            </div>
          ))}
        </div>
      </DocExample>
      <DocExample title="Breakpoint" desc="Thử thu hẹp cửa sổ trình duyệt — mốc đang áp dụng đổi màu." code={"const bp = useBreakpoint()            // 'base' | 'sm' | 'md' | 'lg' | 'xl'\nconst wide = useBreakpointUp('md')\nconst cols = useResponsive({ base: 1, md: 2, lg: 4 })"}>
        <div className="relative h-14 rounded bg-surface-3">
          {(['base', 'sm', 'md', 'lg', 'xl'] as const).map((k, i, arr) => {
            const from = k === 'base' ? 0 : BREAKPOINTS[k]
            const next = arr[i + 1]
            const to = next ? BREAKPOINTS[next as keyof typeof BREAKPOINTS] : max
            return (
              <div key={k} data-active={bp === k || undefined} className="absolute inset-y-0 flex flex-col justify-center border-e border-white px-2 text-200 data-active:bg-brand data-active:text-fg-on-brand" style={{ left: `${(from / max) * 100}%`, width: `${((to - from) / max) * 100}%` }}>
                <b>{k}</b>
                <span>≥ {from}px</span>
              </div>
            )
          })}
        </div>
        <BongInline gap="l">
          <ValueBox label="useBreakpoint()">{bp}</ValueBox>
          <ValueBox label="useResponsive({ base, sm, md, lg })">{cols}</ValueBox>
          <ValueBox label="window.innerWidth">{typeof window === 'undefined' ? '-' : window.innerWidth}px</ValueBox>
        </BongInline>
      </DocExample>
    </>
  )
}

// ═══════════════ Stack
export function StackDemo() {
  const [dir, setDir] = useState<'vertical' | 'horizontal'>('horizontal')
  const [gap, setGap] = useState<Space>('m')
  const [align, setAlign] = useState<'start' | 'center' | 'end' | 'stretch'>('center')
  const [justify, setJustify] = useState<'start' | 'center' | 'end' | 'between'>('start')
  const [divider, setDivider] = useState(false)
  return (
    <>
      <DocExample
        title="Thử thuộc tính"
        code={`<BongStack direction="${dir}" gap="${gap}" align="${align}" justify="${justify}"${divider ? ' divider' : ''}>\n  <Box /> <Box /> <Box />\n</BongStack>`}
      >
        <BongGrid columns={{ base: 1, md: 2 }} gap="m">
          <BongRadioGroup aria-label="direction" layout="horizontal" value={dir} onChange={setDir} options={opts(['vertical', 'horizontal'] as const)} />
          <BongRadioGroup aria-label="gap" layout="horizontal" value={gap} onChange={setGap} options={opts(['xs', 's', 'm', 'l', 'xxl'] as const)} />
          <BongRadioGroup aria-label="align" layout="horizontal" value={align} onChange={setAlign} options={opts(['start', 'center', 'end', 'stretch'] as const)} />
          <BongRadioGroup aria-label="justify" layout="horizontal" value={justify} onChange={setJustify} options={opts(['start', 'center', 'end', 'between'] as const)} />
          <BongSwitch checked={divider} onChange={setDivider} label="divider" />
        </BongGrid>
        <div className="rounded-lg bg-canvas p-3">
          <BongStack data-testid="stack-playground" direction={dir} gap={gap} align={align} justify={justify} divider={divider} className="min-h-40 rounded border border-stroke-2 bg-surface p-2">
            <Box h={40}>1</Box>
            <Box h={72}>2</Box>
            <Box h={52}>3</Box>
          </BongStack>
        </div>
      </DocExample>
      <DocExample
        title="Inline + Spacer — thanh thao tác"
        code={'<BongInline>\n  <BongButton>Lọc</BongButton> <BongButton>Nhóm</BongButton>\n  <BongSpacer />\n  <BongButton appearance="primary">Thêm rủi ro</BongButton>\n</BongInline>'}
      >
        <BongInline>
          <BongButton icon="filter">Lọc</BongButton>
          <BongButton icon="folder">Nhóm</BongButton>
          <BongBadge appearance="tint" color="informative">3 bộ lọc</BongBadge>
          <BongSpacer />
          <BongButton appearance="primary" icon="add">Thêm rủi ro</BongButton>
        </BongInline>
      </DocExample>
      <DocExample title="Responsive — form xếp dọc trên điện thoại, ngang trên màn rộng" code={"<BongStack direction={{ base: 'vertical', md: 'horizontal' }} gap=\"l\">"}>
        <BongStack direction={{ base: 'vertical', md: 'horizontal' }} gap="l" align={{ base: 'stretch', md: 'end' }}>
          <BongStack gap="xs" grow><span className="text-200 font-semibold">Mã rủi ro</span><BongInput aria-label="Mã rủi ro" value="RR-1024" onChange={() => {}} /></BongStack>
          <BongStack gap="xs" grow><span className="text-200 font-semibold">Người phụ trách</span><BongInput aria-label="Người phụ trách" value="Nguyễn Văn An" onChange={() => {}} /></BongStack>
          <BongButton appearance="primary">Tìm</BongButton>
        </BongStack>
      </DocExample>
    </>
  )
}

// ═══════════════ Grid
const KPIS = [
  { t: 'Rủi ro đang mở', v: '128', d: '+6 tuần này', c: 'text-danger' },
  { t: 'Đã xử lý', v: '342', d: '+18', c: 'text-success' },
  { t: 'Quá hạn', v: '9', d: '−3', c: 'text-success' },
  { t: 'Tổn thất ước tính', v: '12,4 tỷ', d: '+1,2 tỷ', c: 'text-danger' },
  { t: 'KRI vượt ngưỡng', v: '4', d: 'không đổi', c: 'text-fg-3' },
]
export function GridDemo() {
  const [min, setMin] = useState(200)
  return (
    <>
      <DocExample title="Tự chia cột theo bề rộng tối thiểu" desc="Không cần breakpoint: ô ≥ minItemWidth, thừa chỗ thì thêm cột, thiếu thì xuống hàng." bg="canvas" code={`<BongGrid minItemWidth={${min}} gap="m">\n  {kpis.map((k) => <BongCard key={k.t}>…</BongCard>)}\n</BongGrid>`}>
        <label className="flex items-center gap-3 text-200">
          minItemWidth
          <input type="range" min={140} max={400} step={20} value={min} onChange={(e) => setMin(+e.target.value)} className="accent-[var(--bong-brand)]" />
          <b className="tabular-nums">{min}px</b>
        </label>
        <BongGrid minItemWidth={min} gap="m" data-testid="kpi-grid">
          {KPIS.map((k) => (
            <BongCard key={k.t}>
              <div className="text-200 text-fg-3">{k.t}</div>
              <div className="text-600 font-semibold">{k.v}</div>
              <div className={cx('text-200', k.c)}>{k.d}</div>
            </BongCard>
          ))}
        </BongGrid>
      </DocExample>
      <DocExample title="Lưới 12 cột + span" code={'<BongGrid columns={12} gap="s">\n  <BongGridItem span={8}>…</BongGridItem>\n  <BongGridItem span={4}>…</BongGridItem>\n  <BongGridItem span="full">…</BongGridItem>\n</BongGrid>'}>
        <BongGrid columns={12} gap="s">
          {Array.from({ length: 12 }, (_, i) => <Box key={i} h={24} className="text-[11px] font-normal">{i + 1}</Box>)}
          <BongGridItem span={8}><Box h={56}>span 8 — biểu đồ</Box></BongGridItem>
          <BongGridItem span={4}><Box h={56}>span 4 — KPI</Box></BongGridItem>
          <BongGridItem span={4}><Box>4</Box></BongGridItem>
          <BongGridItem span={4}><Box>4</Box></BongGridItem>
          <BongGridItem span={4}><Box>4</Box></BongGridItem>
          <BongGridItem span="full"><Box>span full — bảng chi tiết</Box></BongGridItem>
        </BongGrid>
      </DocExample>
      <DocExample title="Responsive — form 1 / 2 / 3 cột" desc="Thu hẹp cửa sổ để thấy số cột đổi theo breakpoint." code={"<BongGrid columns={{ base: 1, md: 2, lg: 3 }} gap=\"m\">\n  …\n  <BongGridItem span={{ base: 1, md: 'full' }}>Mô tả</BongGridItem>\n</BongGrid>"}>
        <BongGrid columns={{ base: 1, md: 2, lg: 3 }} gap="m">
          {['Mã rủi ro', 'Tên rủi ro', 'Đơn vị', 'Người phụ trách', 'Mức độ', 'Hạn xử lý'].map((l) => (
            <BongStack key={l} gap="xs"><span className="text-200 font-semibold">{l}</span><BongInput aria-label={l} placeholder={l} /></BongStack>
          ))}
          <BongGridItem span={{ base: 1, md: 'full' }}><BongStack gap="xs"><span className="text-200 font-semibold">Mô tả</span><BongInput aria-label="Mô tả" placeholder="Mô tả chi tiết" /></BongStack></BongGridItem>
        </BongGrid>
      </DocExample>
    </>
  )
}

// ═══════════════ Container
export function ContainerDemo() {
  const [size, setSize] = useState<'sm' | 'md' | 'lg' | 'xl' | 'full'>('md')
  const scale = 0.42
  return (
    <DocExample title="Bề rộng nội dung trên màn 1920px (thu nhỏ)" bg="canvas" code={`<BongContainer size="${size}">\n  <BongPageHeader … />\n  <form>…</form>\n</BongContainer>`}>
      <BongRadioGroup aria-label="size" layout="horizontal" value={size} onChange={setSize} options={opts(['sm', 'md', 'lg', 'xl', 'full'] as const)} />
      <div className="mx-auto overflow-hidden rounded border border-stroke-2 bg-surface-3" style={{ width: 1920 * scale, height: 520 * scale }}>
        <div style={{ width: 1920, height: 520, transform: `scale(${scale})`, transformOrigin: '0 0' }} className="bg-surface-2 py-8">
          <BongContainer size={size} padding="xxxl" className="h-full">
            <div className="flex h-full flex-col gap-6 rounded-xl border-4 border-dashed border-brand bg-surface p-10">
              <div className="h-14 w-2/5 rounded-lg bg-fg/15" />
              <div className="h-8 w-4/5 rounded-lg bg-fg/10" />
              <div className="grid flex-1 grid-cols-2 gap-6">
                <div className="rounded-lg bg-brand-subtle" />
                <div className="rounded-lg bg-brand-subtle" />
              </div>
            </div>
          </BongContainer>
        </div>
      </div>
      <span className="text-200 text-fg-3">size="{size}" → tối đa {size === 'full' ? '100%' : `${{ sm: 640, md: 960, lg: 1280, xl: 1600 }[size]}px`}</span>
    </DocExample>
  )
}

// ═══════════════ App shell (Outlook)
const FOLDERS = [
  { key: 'inbox', icon: 'mail', label: 'Hộp thư rủi ro', count: 12 },
  { key: 'mine', icon: 'person', label: 'Giao cho tôi', count: 4 },
  { key: 'flag', icon: 'flag', label: 'Đánh dấu' },
  { key: 'done', icon: 'success', label: 'Đã xử lý' },
  { key: 'archive', icon: 'folder', label: 'Lưu trữ' },
]
const UNITS = [
  { key: 'credit', label: 'Khối Tín dụng', count: 7 },
  { key: 'ops', label: 'Khối Vận hành', count: 3 },
  { key: 'it', label: 'Khối Công nghệ', count: 2 },
]
const INBOX = RISKS.slice(0, 14)
const ago = (i: number) => (i < 3 ? `${9 - i}:${(i * 17) % 60 < 10 ? '0' : ''}${(i * 17) % 60}` : i < 7 ? 'Hôm qua' : `${12 - (i % 9)}/12`)

function RiskList({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  return (
    <ul role="listbox" aria-label="Danh sách rủi ro" className="m-0 flex list-none flex-col p-0">
      {INBOX.map((r, i) => (
        <li
          key={r.id}
          role="option"
          aria-selected={r.id === selected}
          tabIndex={r.id === selected ? 0 : -1}
          onClick={() => onSelect(r.id)}
          onKeyDown={(e) => {
            const j = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : -1
            if (j >= 0 && j < INBOX.length) {
              e.preventDefault()
              onSelect(INBOX[j].id)
              ;(e.currentTarget.parentElement?.children[j] as HTMLElement)?.focus()
            }
          }}
          className={cx(
            'relative flex cursor-pointer gap-3 border-b border-stroke-3 px-3 py-2.5 outline-none focus-visible:ring-fluent',
            r.id === selected ? 'bg-selected' : 'hover:bg-hover',
            i < 4 && "before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-brand before:content-['']",
          )}
        >
          <BongAvatar name={r.owner} size={32} />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-baseline gap-2">
              <span className={cx('truncate text-300', i < 4 ? 'font-semibold' : '')}>{r.owner}</span>
              <span className="ms-auto shrink-0 text-200 text-fg-3">{ago(i)}</span>
            </div>
            <span className={cx('truncate text-300', i < 4 ? 'font-semibold text-brand-fg' : 'text-fg')}>{r.title}</span>
            <span className="truncate text-200 text-fg-3">{r.id} · {r.dept} · {statusText[r.status]}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
function ReadingPane({ risk, onClose }: { risk: Risk; onClose?: () => void }) {
  const lv = levelBadge[risk.level]
  return (
    <div className="flex h-full flex-col bg-surface">
      <BongPageHeader
        level={2}
        title={risk.title}
        meta={<BongBadge appearance="tint" color={lv.color}>{lv.text}</BongBadge>}
        onBack={onClose}
        actions={
          <BongToolbar label="Thao tác rủi ro" size="small">
            <BongButton size="small" appearance="subtle" icon="send">Chuyển tiếp</BongButton>
            <BongButton size="small" appearance="subtle" icon="success">Đóng rủi ro</BongButton>
            <BongButton size="small" appearance="subtle" icon="more" aria-label="Thêm thao tác" />
          </BongToolbar>
        }
        description={`${risk.id} · ${risk.dept} · Phụ trách: ${risk.owner}`}
      />
      <div className="flex flex-col gap-3 p-6 text-300 leading-6">
        <p className="m-0">Phát hiện trong đợt rà soát định kỳ. Điểm rủi ro hiện tại <b>{risk.score}</b>/25, tổn thất ước tính <b>{(risk.loss / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ ₫</b>.</p>
        <p className="m-0 text-fg-2">Hạn xử lý {risk.due.toLocaleDateString('vi-VN')}. Đề nghị đơn vị cập nhật kế hoạch khắc phục và bằng chứng kiểm soát trước hạn.</p>
      </div>
    </div>
  )
}

export function AppShellDemo() {
  const [frame, setFrame] = useState<'100%' | '600px' | '380px'>('100%')
  const [folder, setFolder] = useState('inbox')
  const [sel, setSel] = useState(INBOX[0].id)
  const [aside, setAside] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const risk = INBOX.find((r) => r.id === sel)!
  const narrow = frame === '380px'
  const [showDetail, setShowDetail] = useState(false)
  return (
    <DocExample
      id="appshell-outlook"
      title="Ứng dụng kiểu Outlook"
      desc={<>Bấm ☰ để thu gọn nav (chỉ còn icon + tooltip). AppShell đo bề rộng <b>của chính khung</b>: ví dụ này đặt <code>compactBelow="sm"</code> nên khung &lt; 640px → nav thành drawer; điện thoại → danh sách và chi tiết thành 2 màn. Ứng dụng toàn màn hình dùng mặc định <code>'md'</code> (1024px).</>}
      padded={false}
      code={`<BongAppShell
  height={560}
  compactBelow="sm"
  header={<AppBar left={<BongAppShellNavToggle />} />}
  nav={<>
    <BongNavItem icon="mail" label="Hộp thư rủi ro" count={12} active />
    <BongNavItem icon="person" label="Giao cho tôi" count={4} />
  </>}
  navCollapsed={collapsed} onNavCollapsedChange={setCollapsed}
  aside={showAside && <Details />}
>
  <BongSplitPane defaultSize={340} min={260} storageKey="inbox">
    <RiskList />
    <ReadingPane />
  </BongSplitPane>
</BongAppShell>`}
    >
      <div className="flex flex-wrap items-center gap-4 border-b border-stroke-2 bg-surface-2 px-4 py-2 text-200">
        <BongRadioGroup aria-label="Bề rộng khung" layout="horizontal" value={frame} onChange={(v) => (setFrame(v), setShowDetail(false))} options={[{ label: 'Rộng', value: '100%' }, { label: 'Hẹp (600)', value: '600px' }, { label: 'Điện thoại (380)', value: '380px' }]} />
        <BongSwitch checked={aside} onChange={(v) => (setAside(v), v && setCollapsed(true))} label="Cột phụ (aside) — tự thu gọn nav" />
        <span className="ms-auto text-fg-3">navCollapsed: <b>{String(collapsed)}</b></span>
      </div>
      <div className="bg-canvas p-3">
        <div className="mx-auto overflow-hidden rounded-lg border border-stroke-2 shadow-4 transition-[width] duration-300" style={{ width: frame }} data-testid="shell-frame">
          <BongAppShell
            height={560}
            asideWidth={260}
            compactBelow="sm"
            mainAs="div"
            navCollapsed={collapsed}
            onNavCollapsedChange={setCollapsed}
            header={
              <div className="flex h-12 items-center gap-2 bg-brand px-2 text-fg-on-brand">
                <BongAppShellNavToggle className="hover:bg-white/15" />
                <span className="font-semibold">Quản trị rủi ro</span>
                {!narrow && (
                  <div className="mx-auto w-full max-w-90 [&_span]:bg-white/94">
                    <BongInput icon="search" size="small" placeholder="Tìm rủi ro, người, đơn vị" appearance="filled" />
                  </div>
                )}
                {narrow && <BongSpacer />}
                <BongAvatar name="Đào Đức Hiếu" size={28} presence="available" />
              </div>
            }
            nav={({ collapsed: mini }) => (
              <div className="flex flex-col gap-0.5 p-2">
                {!mini && <div className="px-2.5 pt-1 pb-1.5 text-200 font-semibold text-fg-3 uppercase">Thư mục</div>}
                {FOLDERS.map((f) => <BongNavItem key={f.key} icon={f.icon} label={f.label} count={f.count} active={folder === f.key} onClick={() => setFolder(f.key)} />)}
                {!mini && <div className="mt-3 px-2.5 pb-1.5 text-200 font-semibold text-fg-3 uppercase">Theo đơn vị</div>}
                {mini && <hr className="my-2 w-full border-stroke-2" />}
                {UNITS.map((u) => <BongNavItem key={u.key} icon="people" label={u.label} count={u.count} level={1} active={folder === u.key} onClick={() => setFolder(u.key)} />)}
              </div>
            )}
            aside={
              aside && (
                <div className="flex flex-col gap-3 p-4 text-300">
                  <b>Người liên quan</b>
                  {RISKS.slice(3, 7).map((r) => <BongInline key={r.id} gap="s"><BongAvatar name={r.owner} size={24} /> {r.owner}</BongInline>)}
                </div>
              )
            }
            footer={<div className="flex h-7 items-center gap-3 px-3 text-200 text-fg-3">Đã đồng bộ 09:41 <BongSpacer /> {INBOX.length} mục</div>}
          >
            {narrow ? (
              showDetail ? <ReadingPane risk={risk} onClose={() => setShowDetail(false)} /> : <div className="bg-surface"><RiskList selected={sel} onSelect={(id) => (setSel(id), setShowDetail(true))} /></div>
            ) : (
              <BongSplitPane defaultSize={300} min={220} minFlexible={260} className="h-full bg-surface" separatorLabel="Đổi bề rộng danh sách">
                <RiskList selected={sel} onSelect={setSel} />
                <ReadingPane risk={risk} />
              </BongSplitPane>
            )}
          </BongAppShell>
        </div>
      </div>
    </DocExample>
  )
}

// ═══════════════ SplitPane
export function SplitPaneDemo() {
  const [w, setW] = useState(280)
  return (
    <>
      <DocExample
        id="split-basic"
        title="Danh sách | chi tiết — kéo, bàn phím, thu gọn"
        desc="Kéo thanh chia, hoặc Tab tới rồi dùng ← → (Shift: bước lớn), Home / End. Bấm đúp hoặc Enter để thu gọn / mở lại."
        padded={false}
        code={'const [w, setW] = useState(280)\n<BongSplitPane size={w} onSizeChange={setW} min={200} collapsible storageKey="risk-list">\n  <List />\n  <Detail />\n</BongSplitPane>'}
      >
        <BongSplitPane size={w} onSizeChange={setW} min={200} collapsible className="h-72" separatorLabel="Đổi bề rộng danh sách">
          <div className="flex flex-col gap-1 p-3">
            {RISKS.slice(0, 8).map((r) => <div key={r.id} className="truncate rounded px-2 py-1 text-300 hover:bg-hover">{r.id} · {r.title}</div>)}
          </div>
          <div className="flex h-full flex-col gap-2 bg-surface-2 p-4">
            <ValueBox label="size (px)">{w}</ValueBox>
            <span className="text-200 text-fg-3">Vùng này co giãn, tối thiểu 160px (minFlexible).</span>
          </div>
        </BongSplitPane>
      </DocExample>
      <DocExample title="Dọc + lồng nhau — 3 vùng" padded={false} code={'<BongSplitPane defaultSize={220}>\n  <Nav />\n  <BongSplitPane direction="vertical" defaultSize={160} primary="second">\n    <Table />\n    <Chart />\n  </BongSplitPane>\n</BongSplitPane>'}>
        <BongSplitPane defaultSize={220} min={160} className="h-80">
          <Box className="h-full rounded-none border-0">Cây đơn vị</Box>
          <BongSplitPane direction="vertical" defaultSize={140} min={80} minFlexible={80} primary="second" className="h-full">
            <Box className="h-full rounded-none border-0 bg-surface-2">Bảng dữ liệu (co giãn)</Box>
            <Box className="h-full rounded-none border-0">Biểu đồ (primary="second", cố định 140px)</Box>
          </BongSplitPane>
        </BongSplitPane>
      </DocExample>
    </>
  )
}

// ═══════════════ Page header
export function PageHeaderDemo() {
  const [tab, setTab] = useState('info')
  return (
    <>
      <DocExample
        title="Trang chi tiết đầy đủ"
        padded={false}
        bg="canvas"
        code={`<BongPageHeader
  breadcrumb={<BongBreadcrumb size="small" items={[…]} />}
  onBack={() => history.back()}
  title="RR-1024 · Phê duyệt tín dụng vượt hạn mức"
  meta={<BongBadge appearance="tint" color="danger">Nghiêm trọng</BongBadge>}
  description="Khối Tín dụng · Phụ trách: Nguyễn Văn An · Hạn 31/12/2026"
  actions={<>
    <BongButton>Chỉnh sửa</BongButton>
    <BongButton appearance="primary">Gửi phê duyệt</BongButton>
  </>}
  tabs={<BongTabs value={tab} onChange={setTab} tabs={[…]} />}
/>`}
      >
        <BongPageHeader
          breadcrumb={<BongBreadcrumb size="small" items={[{ label: 'Quản trị rủi ro', icon: 'home' }, { label: 'Sổ đăng ký rủi ro' }, { label: 'RR-1024' }]} />}
          onBack={() => toast.info('Quay lại danh sách')}
          title="RR-1024 · Phê duyệt tín dụng vượt hạn mức"
          meta={
            <>
              <BongBadge appearance="tint" color="danger">Nghiêm trọng</BongBadge>
              <BongBadge appearance="outline" color="informative">Đang xử lý</BongBadge>
            </>
          }
          description="Khối Tín dụng · Phụ trách: Nguyễn Văn An · Hạn xử lý 31/12/2026"
          actions={
            <>
              <BongTooltip content="Theo dõi"><BongButton appearance="subtle" icon="star" aria-label="Theo dõi" /></BongTooltip>
              <BongButton icon="edit">Chỉnh sửa</BongButton>
              <BongButton appearance="primary" icon="send">Gửi phê duyệt</BongButton>
            </>
          }
          tabs={<BongTabs value={tab} onChange={setTab} tabs={[{ key: 'info', label: 'Thông tin' }, { key: 'actions', label: 'Hành động khắc phục', count: 3 }, { key: 'kri', label: 'KRI' }, { key: 'log', label: 'Lịch sử' }]} />}
        />
        <div className="p-6 text-300 text-fg-3">Nội dung tab “{tab}”…</div>
      </DocExample>
      <DocExample title="Tối giản — level 2 trong vùng con" code={'<BongPageHeader level={2} title="Hành động khắc phục" actions={<BongButton icon="add">Thêm</BongButton>} />'}>
        <div className="overflow-hidden rounded-lg border border-stroke-2">
          <BongPageHeader level={2} title="Hành động khắc phục" description="3 hành động · 1 quá hạn" actions={<BongButton icon="add">Thêm</BongButton>} />
          <div className="p-4 text-300 text-fg-3">…</div>
        </div>
      </DocExample>
    </>
  )
}

// ═══════════════ Toolbar
export function ToolbarDemo() {
  const [bold, setBold] = useState(false)
  return (
    <>
      <DocExample
        id="toolbar-cmd"
        title="Thanh lệnh danh sách"
        desc="Tab vào thanh → dùng ← → Home End để đi giữa các nút; Tab lần nữa để ra khỏi thanh."
        padded={false}
        code={`<BongToolbar label="Lệnh rủi ro" appearance="bar">
  <BongToolbarGroup label="Tạo">
    <BongButton appearance="subtle" icon="add">Mới</BongButton>
  </BongToolbarGroup>
  <BongToolbarDivider />
  <BongToolbarGroup label="Phê duyệt">…</BongToolbarGroup>
  <BongSpacer />
  <BongButton appearance="subtle" icon="more" aria-label="Khác" />
</BongToolbar>`}
      >
        <BongToolbar label="Lệnh rủi ro" appearance="bar">
          <BongToolbarGroup label="Tạo">
            <BongButton appearance="subtle" icon="add" onClick={() => toast.info('Mới')}>Mới</BongButton>
            <BongButton appearance="subtle" icon="delete">Xoá</BongButton>
          </BongToolbarGroup>
          <BongToolbarDivider />
          <BongToolbarGroup label="Phê duyệt">
            <BongButton appearance="subtle" icon="success">Phê duyệt</BongButton>
            <BongButton appearance="subtle" icon="dismiss">Từ chối</BongButton>
            <BongButton appearance="subtle" icon="send" disabled>Chuyển cấp</BongButton>
          </BongToolbarGroup>
          <BongToolbarDivider />
          <BongButton appearance="subtle" icon="download">Xuất</BongButton>
          <BongButton appearance="subtle" icon="print">In</BongButton>
          <BongSpacer />
          <BongButton appearance="subtle" icon="more" aria-label="Thao tác khác" />
        </BongToolbar>
        <div className="p-4 text-200 text-fg-3">Nút “Chuyển cấp” bị vô hiệu nên được bỏ qua khi dùng phím mũi tên.</div>
      </DocExample>
      <DocExample title="Cỡ nhỏ — thanh định dạng" code={'<BongToolbar label="Định dạng" size="small">…</BongToolbar>'}>
        <BongToolbar label="Định dạng" size="small">
          <BongButton size="small" appearance={bold ? 'secondary' : 'subtle'} aria-pressed={bold} onClick={() => setBold((b) => !b)} className="w-7 font-bold">B</BongButton>
          <BongButton size="small" appearance="subtle" className="w-7 italic">I</BongButton>
          <BongButton size="small" appearance="subtle" className="w-7 underline">U</BongButton>
          <BongToolbarDivider />
          <BongButton size="small" appearance="subtle" icon="link" aria-label="Chèn liên kết" />
          <BongButton size="small" appearance="subtle" icon="attach" aria-label="Đính kèm" />
        </BongToolbar>
      </DocExample>
    </>
  )
}
