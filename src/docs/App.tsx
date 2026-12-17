import { useEffect, useMemo, useState } from 'react'
import {
  BongDrawer, BongProvider, BongSegmented, BongField, type BongDensity, type BongTheme,
  BongAvatar, BongBreadcrumb, BongButton, BongIcon, BongInput, BongMessageBar, BongSelect, BongTable, BongToaster, BongTooltip, cx, toast,
  type SelectOption, type TableColumn,
} from '../bong-ui'
import { Demos } from './Demos'
import { GROUPS, PAGES, pageByKey, type PropDoc } from './meta'

const readHash = () => {
  const k = location.hash.replace(/^#\/?/, '')
  return pageByKey[k] ? k : 'intro'
}
const norm = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd')
const SEARCH_OPTIONS: SelectOption[] = PAGES.map((p) => {
  const g = GROUPS.find((x) => x.key === p.group)?.title
  return { label: p.title, value: p.key, icon: p.icon, description: p.component ?? g, group: g }
})
const code = (cls: string) => (_r: PropDoc, v: string) => <code className={cls}>{v}</code>
const C_NAME = 'font-mono text-[12.5px] font-semibold text-fg'
const C_TYPE = 'font-mono text-200 leading-normal text-[#8e3ba8] dark:text-[#d59dff]'
const PROP_COLS: TableColumn<PropDoc>[] = [
  { key: 'name', title: 'Tên', width: 200, render: code(C_NAME) },
  { key: 'type', title: 'Kiểu', wrap: true, minWidth: 260, render: code(C_TYPE) },
  { key: 'default', title: 'Mặc định', width: 130, render: (_r, v) => (v ? <code className="font-mono text-200 text-brand-fg">{v}</code> : <span className="text-fg-3">—</span>) },
  { key: 'desc', title: 'Mô tả', wrap: true, minWidth: 220 },
]
const EV_COLS: TableColumn<PropDoc>[] = [
  { key: 'name', title: 'Tên', width: 200, render: code(C_NAME) },
  { key: 'type', title: 'Tham số / kiểu', wrap: true, minWidth: 260, render: code(C_TYPE) },
  { key: 'desc', title: 'Mô tả', wrap: true, minWidth: 220 },
]
const FOUNDATION = ['intro', 'principles', 'colors', 'typography', 'elevation']

function Docs({ openSettings }: { openSettings: () => void }) {
  const [current, setCurrent] = useState(readHash)
  const [navQuery, setNavQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const page = pageByKey[current]
  const group = GROUPS.find((g) => g.key === page.group)!
  const go = (key: string) => {
    if (!pageByKey[key]) return
    if (location.hash !== `#/${key}`) location.hash = `/${key}`
    else setCurrent(key)
  }
  useEffect(() => {
    const onHash = () => setCurrent(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    document.querySelector('[data-main]')?.scrollTo({ top: 0 })
    document.title = `${page.title} — BongUI`
  }, [current])

  const navGroups = useMemo(() => {
    const q = norm(navQuery.trim())
    return GROUPS.map((g) => ({ ...g, pages: PAGES.filter((p) => p.group === g.key && (!q || norm(`${p.title} ${p.component ?? ''} ${p.keywords ?? ''}`).includes(q))) })).filter((g) => g.pages.length)
  }, [navQuery])
  const idx = PAGES.findIndex((p) => p.key === current)
  const prev = PAGES[idx - 1]
  const next = PAGES[idx + 1]
  const hasGuide = !!(page.whenToUse?.length || page.dont?.length)
  const hasApi = !!(page.props?.length || page.events?.length || page.slots?.length)
  const toc = [
    { id: 'sec-examples', label: 'Ví dụ', show: true },
    { id: 'sec-guide', label: 'Hướng dẫn sử dụng', show: hasGuide },
    { id: 'sec-a11y', label: 'Bàn phím & a11y', show: !!page.a11y?.length },
    { id: 'sec-api', label: 'API', show: hasApi },
  ].filter((x) => x.show)
  const importLine = `import { ${page.component?.split(' ')[0]} } from '@/bong-ui'`
  const copyImport = async () => {
    try {
      await navigator.clipboard.writeText(importLine)
      toast.success('Đã sao chép', importLine)
    } catch {
      toast.info(importLine)
    }
  }
  const secTitle = 'm-0 border-b border-stroke-2 pb-2 text-500 font-semibold'
  return (
    <div className="flex h-screen flex-col">
      {/* APP BAR */}
      <header className="relative z-50 flex h-12 shrink-0 items-center gap-3 bg-brand px-4 text-fg-on-brand">
        <a className="flex w-59 items-center gap-2 text-fg-on-brand no-underline" href="#/intro">
          <span className="grid size-6.5 place-items-center rounded-md bg-fg-on-brand text-[15px] font-extrabold text-brand">B</span>
          <span className="text-400 font-semibold">BongUI</span>
          <span className="rounded-[10px] bg-fg-on-brand/18 px-1.5 py-px text-[11px]">React</span>
        </a>
        <div className="w-110 [&>span]:bg-surface" data-tour="search">
          <BongSelect value={null} onChange={(k) => k && go(k)} options={SEARCH_OPTIONS} searchable appearance="filled" placeholder="Tìm component, token…" aria-label="Tìm trong tài liệu" />
        </div>
        <span className="flex-1" />
        <BongTooltip content="Hướng dẫn sử dụng tài liệu" appearance="inverted" placement="bottom">
          <button aria-label="Hướng dẫn" onClick={() => go('tour')} className="size-8 cursor-pointer rounded-full border-0 bg-fg-on-brand/15 font-sans text-400 font-semibold text-fg-on-brand hover:bg-fg-on-brand/28 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-on-brand">?</button>
        </BongTooltip>
        <BongTooltip content="Tuỳ chỉnh giao diện" appearance="inverted" placement="bottom">
          <button aria-label="Tuỳ chỉnh giao diện" onClick={openSettings} className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-fg-on-brand/15 text-fg-on-brand hover:bg-fg-on-brand/28 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-on-brand">
            <BongIcon name="settings" size={18} />
          </button>
        </BongTooltip>
        <span data-tour="me" className="inline-flex rounded-full"><BongAvatar name="Đào Đức Hiếu" size={32} presence="available" /></span>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* SIDEBAR (Outlook folder pane) */}
        <nav data-tour="sidenav" aria-label="Danh mục tài liệu" className="bong-scroll box-border w-65 shrink-0 overflow-y-auto border-e border-stroke-2 bg-surface-2 px-2 pt-2 pb-6">
          <div className="px-1 pt-1 pb-2"><BongInput value={navQuery} onChange={setNavQuery} icon="filter" placeholder="Lọc danh mục" size="small" clearable /></div>
          {navGroups.map((g) => {
            const open = !collapsed.has(g.key) || !!navQuery
            return (
              <div key={g.key} className="mt-1.5 first:mt-0">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setCollapsed((s) => { const n = new Set(s); n.has(g.key) ? n.delete(g.key) : n.add(g.key); return n })}
                  className="flex w-full cursor-pointer items-center gap-1.5 rounded border-0 bg-transparent px-2 py-1.5 text-start font-sans text-200 font-semibold tracking-[0.02em] text-fg-3 uppercase hover:bg-hover hover:text-fg focus-visible:ring-fluent"
                >
                  <BongIcon name="chevron-right" size={12} strokeWidth={2} className={cx('transition-transform duration-200 ease-decel', open && 'rotate-90')} />
                  <span>{g.title}</span>
                  <span className="ms-auto font-normal tracking-normal normal-case">{g.pages.length}</span>
                </button>
                {open && (
                  <div className="flex flex-col gap-px py-0.5">
                    {g.pages.map((p) => {
                      const on = p.key === current
                      return (
                        <a
                          key={p.key}
                          href={`#/${p.key}`}
                          aria-current={on ? 'page' : undefined}
                          className={cx(
                            'group/nav relative flex h-8 items-center gap-2.5 rounded ps-6.5 pe-2.5 text-300 text-fg no-underline hover:bg-hover focus-visible:ring-fluent',
                            on && "bg-selected font-semibold before:absolute before:start-2.5 before:inset-y-2 before:w-[3px] before:rounded-sm before:bg-brand before:content-['']",
                          )}
                        >
                          <BongIcon name={p.icon} size={16} className={on ? 'text-brand' : 'text-fg-3'} />
                          <span>{p.title}</span>
                        </a>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
          {!navGroups.length && <div className="p-3 text-[13px] text-fg-3">Không tìm thấy “{navQuery}”</div>}
        </nav>

        {/* MAIN */}
        <main data-main className="bong-scroll min-w-0 flex-1 overflow-y-auto scroll-smooth bg-surface">
          <div className="flex max-w-310 gap-10 px-10 pt-5 pb-20">
            <article className="flex min-w-0 flex-1 flex-col gap-8">
              <BongBreadcrumb size="small" items={[{ label: 'BongUI', icon: 'home', href: '#/intro' }, { label: group.title, href: `#/${PAGES.find((p) => p.group === group.key)!.key}` }, { label: page.title }]} />
              <header className="-mt-4 flex flex-col gap-2">
                <h1 className="bong-text-title-2 mt-2 mb-0">{page.title}</h1>
                <p className="m-0 max-w-190 text-400 leading-6 text-fg-2">{page.description}</p>
                {page.component && (
                  <div className="mt-1 inline-flex items-center gap-1 self-start rounded-md bg-surface-3 py-0.5 ps-3 pe-0.5">
                    <code className="font-mono text-[13px] text-fg-2">{importLine}</code>
                    <BongButton appearance="subtle" size="small" icon="copy" aria-label="Sao chép import" onClick={copyImport} />
                  </div>
                )}
              </header>

              <section id="sec-examples" className="flex scroll-mt-4 flex-col gap-4">
                {!FOUNDATION.includes(current) && <h2 className={secTitle}>Ví dụ</h2>}
                <Demos key={current} page={current} go={go} />
              </section>

              {hasGuide && (
                <section id="sec-guide" className="flex scroll-mt-4 flex-col gap-4">
                  <h2 className={secTitle}>Hướng dẫn sử dụng</h2>
                  <div className="grid grid-cols-2 gap-4">
                    {page.whenToUse?.length ? (
                      <div className="rounded-lg border border-t-4 border-stroke-2 border-t-success bg-surface px-5 py-4">
                        <div className="flex items-center gap-1.5 font-semibold text-success"><BongIcon name="success" size={18} /> Nên dùng khi</div>
                        <ul className="mt-2.5 mb-0 flex list-none flex-col gap-1.5 ps-5 leading-5">{page.whenToUse.map((x) => <li key={x}>{x}</li>)}</ul>
                      </div>
                    ) : null}
                    {page.dont?.length ? (
                      <div className="rounded-lg border border-t-4 border-stroke-2 border-t-danger bg-surface px-5 py-4">
                        <div className="flex items-center gap-1.5 font-semibold text-danger"><BongIcon name="error" size={18} /> Không nên</div>
                        <ul className="mt-2.5 mb-0 flex list-none flex-col gap-1.5 ps-5 leading-5">{page.dont.map((x) => <li key={x}>{x}</li>)}</ul>
                      </div>
                    ) : null}
                  </div>
                </section>
              )}

              {page.a11y?.length ? (
                <section id="sec-a11y" className="flex scroll-mt-4 flex-col gap-4">
                  <h2 className={secTitle}>Bàn phím &amp; khả năng truy cập</h2>
                  <BongMessageBar intent="info" layout="multiline">
                    <ul className="m-0 flex list-disc flex-col gap-1 ps-4.5">{page.a11y.map((x) => <li key={x}>{x}</li>)}</ul>
                  </BongMessageBar>
                </section>
              ) : null}

              {hasApi && (
                <section id="sec-api" className="flex scroll-mt-4 flex-col gap-4">
                  <h2 className={secTitle}>API</h2>
                  {page.props?.length ? (<><h3 className="mt-1 -mb-1 text-400 font-semibold">Props</h3><BongTable columns={PROP_COLS} rows={page.props} rowKey="name" size="small" bordered /></>) : null}
                  {page.events?.length ? (<><h3 className="mt-1 -mb-1 text-400 font-semibold">Callback &amp; ref</h3><BongTable columns={EV_COLS} rows={page.events} rowKey="name" size="small" bordered /></>) : null}
                  {page.slots?.length ? (<><h3 className="mt-1 -mb-1 text-400 font-semibold">Nội dung tuỳ biến (ReactNode / render)</h3><BongTable columns={EV_COLS} rows={page.slots} rowKey="name" size="small" bordered /></>) : null}
                </section>
              )}

              <nav aria-label="Trang trước / sau" className="grid grid-cols-2 gap-4 border-t border-stroke-2 pt-4">
                {prev ? (
                  <a href={`#/${prev.key}`} className="flex flex-col gap-0.5 rounded-lg border border-stroke-2 px-4 py-3 text-[13px] text-fg no-underline hover:border-brand hover:bg-brand-subtle">
                    <span className="text-fg-3">← Trước</span><b className="text-[15px] text-brand-fg">{prev.title}</b>
                  </a>
                ) : <span />}
                {next && (
                  <a href={`#/${next.key}`} className="flex flex-col gap-0.5 rounded-lg border border-stroke-2 px-4 py-3 text-end text-[13px] text-fg no-underline hover:border-brand hover:bg-brand-subtle">
                    <span className="text-fg-3">Tiếp →</span><b className="text-[15px] text-brand-fg">{next.title}</b>
                  </a>
                )}
              </nav>
            </article>

            {toc.length > 1 && (
              <aside aria-label="Trên trang này" className="sticky top-5 flex w-45 shrink-0 flex-col gap-0.5 self-start border-s border-stroke-2 ps-3">
                <div className="mb-1 text-200 font-semibold tracking-[0.02em] text-fg-3 uppercase">Trên trang này</div>
                {toc.map((x) => (
                  <button key={x.id} type="button" onClick={() => document.getElementById(x.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="cursor-pointer border-0 bg-transparent py-1 text-start font-sans text-[13px] text-fg-2 hover:text-brand-fg">
                    {x.label}
                  </button>
                ))}
              </aside>
            )}
          </div>
        </main>
      </div>
      <BongToaster />
    </div>
  )
}

// ─────────── Cấu hình giao diện (lưu localStorage)
type Prefs = { theme: BongTheme; density: BongDensity; locale: string; dir: 'ltr' | 'rtl' }
const DEFAULT_PREFS: Prefs = { theme: 'light', density: 'comfortable', locale: 'vi-VN', dir: 'ltr' }
const loadPrefs = (): Prefs => {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('bong-docs-prefs') ?? '{}') }
  } catch {
    return DEFAULT_PREFS
  }
}

export function App() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [open, setOpen] = useState(false)
  const set = (p: Partial<Prefs>) =>
    setPrefs((o) => {
      const n = { ...o, ...p }
      try {
        localStorage.setItem('bong-docs-prefs', JSON.stringify(n))
      } catch {
        /* storage bị chặn */
      }
      return n
    })
  return (
    <BongProvider theme={prefs.theme} density={prefs.density} locale={prefs.locale} dir={prefs.dir}>
      <Docs openSettings={() => setOpen(true)} />
      <BongDrawer open={open} onOpenChange={setOpen} title="Tuỳ chỉnh giao diện" size="small">
        <div className="flex flex-col gap-5">
          <BongField label="Theme">
            <BongSegmented block aria-label="Theme" value={prefs.theme} onChange={(theme) => set({ theme })} options={[{ label: 'Sáng', value: 'light' }, { label: 'Tối', value: 'dark' }, { label: 'Tương phản', value: 'high-contrast' }, { label: 'Hệ thống', value: 'system' }]} />
          </BongField>
          <BongField label="Mật độ" hint="Compact: control thấp hơn (28px), bảng dày hơn">
            <BongSegmented block aria-label="Mật độ" value={prefs.density} onChange={(density) => set({ density })} options={[{ label: 'Thoải mái', value: 'comfortable' }, { label: 'Gọn', value: 'compact' }]} />
          </BongField>
          <BongField label="Ngôn ngữ component" hint="Chuỗi giao diện của component (nút, thông báo lỗi, lịch…). Nội dung tài liệu vẫn là tiếng Việt.">
            <BongSegmented block aria-label="Ngôn ngữ" value={prefs.locale} onChange={(locale) => set({ locale })} options={[{ label: 'Tiếng Việt', value: 'vi-VN' }, { label: 'English', value: 'en-US' }]} />
          </BongField>
          <BongField label="Hướng chữ">
            <BongSegmented block aria-label="Hướng chữ" value={prefs.dir} onChange={(dir) => set({ dir })} options={[{ label: 'Trái → phải', value: 'ltr' }, { label: 'Phải → trái (RTL)', value: 'rtl' }]} />
          </BongField>
          <BongButton onClick={() => set(DEFAULT_PREFS)}>Đặt lại mặc định</BongButton>
        </div>
      </BongDrawer>
    </BongProvider>
  )
}
