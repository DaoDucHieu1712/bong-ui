import { useT } from '../provider/BongProvider'
import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { BongIcon } from '../components/Icon'
import { BongTooltip } from '../components/Tooltip'
import { cn } from '../components/tv'
import { useControllable, useEscape, useFocusTrap } from '../hooks'
import { BREAKPOINTS } from './tokens'

export interface AppShellState {
  /** Nav đang thu gọn (chỉ icon) — chế độ rộng */
  collapsed: boolean
  /** Khung hẹp hơn `compactBelow`: nav thành drawer */
  compact: boolean
  /** Drawer nav đang mở — chế độ hẹp */
  navOpen: boolean
  /** Bấm nút ☰: rộng → thu gọn/mở rộng; hẹp → mở/đóng drawer */
  toggleNav: () => void
  closeNav: () => void
  navId: string
}
const Ctx = createContext<AppShellState | null>(null)
/** Trạng thái khung (dùng trong header / nav để vẽ nút ☰, NavItem…) */
export const useAppShell = () => useContext(Ctx)

export interface AppShellProps {
  /** Thanh trên cùng (logo, tìm kiếm, tài khoản) */
  header?: ReactNode
  /** Cột điều hướng; nhận trạng thái để vẽ dạng thu gọn */
  nav?: ReactNode | ((s: AppShellState) => ReactNode)
  navLabel?: string
  navWidth?: number
  /** Bề rộng khi thu gọn (0 = ẩn hẳn) */
  navCollapsedWidth?: number
  navCollapsed?: boolean
  defaultNavCollapsed?: boolean
  onNavCollapsedChange?: (collapsed: boolean) => void
  /** Khung hẹp hơn mốc này → nav thành drawer phủ lên nội dung. false = không bao giờ */
  compactBelow?: keyof typeof BREAKPOINTS | false
  /** Cột phụ bên phải (chi tiết, bộ lọc, trợ lý) */
  aside?: ReactNode
  asideWidth?: number
  asideLabel?: string
  footer?: ReactNode
  /** Chiều cao khung; mặc định cả màn hình */
  height?: number | string
  /** Thẻ của vùng chính — dùng 'div' khi khung nằm trong một trang đã có <main> */
  mainAs?: ElementType
  className?: string
  children?: ReactNode
}

/** Khung ứng dụng kiểu Outlook: header · nav (thu gọn / drawer) · nội dung · aside · footer */
export function BongAppShell({
  header, nav, navLabel: navLabelProp, navWidth = 260, navCollapsedWidth = 48, navCollapsed, defaultNavCollapsed = false, onNavCollapsedChange,
  compactBelow = 'md', aside, asideWidth = 320, asideLabel: asideLabelProp, footer, height = '100dvh', mainAs: Main = 'main', className, children,
}: AppShellProps) {
  const tr = useT()
  const navLabel = navLabelProp ?? tr('mainNav')
  const asideLabel = asideLabelProp ?? tr('asideLabel')
  const root = useRef<HTMLDivElement>(null)
  const drawer = useRef<HTMLElement>(null)
  const navId = useId()
  const [collapsed, setCollapsed] = useControllable(navCollapsed, defaultNavCollapsed, onNavCollapsedChange)
  const [width, setWidth] = useState(0)
  const [navOpen, setNavOpen] = useState(false)
  useEffect(() => {
    const el = root.current
    if (!el) return
    setWidth(el.clientWidth)
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const compact = compactBelow !== false && width > 0 && width < BREAKPOINTS[compactBelow]
  useEffect(() => {
    if (!compact) setNavOpen(false)
  }, [compact])
  const drawerOpen = compact && navOpen
  useFocusTrap(drawer, drawerOpen)
  useEscape(drawerOpen, () => setNavOpen(false))

  const state: AppShellState = {
    collapsed: !compact && !!collapsed,
    compact,
    navOpen: drawerOpen,
    toggleNav: () => (compact ? setNavOpen((o) => !o) : setCollapsed(!collapsed)),
    closeNav: () => setNavOpen(false),
    navId,
  }
  const navNode = typeof nav === 'function' ? nav(state) : nav
  const navW = compact ? navWidth : collapsed ? navCollapsedWidth : navWidth
  return (
    <Ctx.Provider value={state}>
      <div ref={root} data-compact={compact || undefined} className={cn('relative flex flex-col overflow-hidden bg-canvas font-sans text-fg', className)} style={{ height }}>
        {header && <header className="relative z-[2] shrink-0">{header}</header>}
        <div className="relative flex min-h-0 flex-1">
          {nav && !compact && (
            <nav
              id={navId}
              aria-label={navLabel}
              className="bong-scroll box-border shrink-0 overflow-x-hidden overflow-y-auto border-e border-stroke-2 bg-surface-2 transition-[width] duration-200 ease-decel"
              style={{ width: navW, display: navW === 0 ? 'none' : undefined } as CSSProperties}
            >
              {navNode}
            </nav>
          )}
          {nav && drawerOpen && (
            <>
              <div aria-hidden className="absolute inset-0 z-[3] bg-scrim animate-fade-in" onClick={() => setNavOpen(false)} />
              <nav
                ref={drawer}
                id={navId}
                aria-label={navLabel}
                tabIndex={-1}
                className="bong-scroll absolute inset-y-0 start-0 z-[4] box-border overflow-y-auto bg-surface-2 shadow-64 outline-none animate-slide-in-start"
                style={{ width: Math.min(navWidth, 320) }}
              >
                {navNode}
              </nav>
            </>
          )}
          <Main tabIndex={-1} className="bong-scroll relative min-w-0 flex-1 overflow-auto outline-none">{children}</Main>
          {aside && !compact && (
            <aside aria-label={asideLabel} className="bong-scroll box-border shrink-0 overflow-y-auto border-s border-stroke-2 bg-surface" style={{ width: asideWidth }}>
              {aside}
            </aside>
          )}
        </div>
        {aside && compact && <aside aria-label={asideLabel} className="bong-scroll max-h-[35%] shrink-0 overflow-y-auto border-t border-stroke-2 bg-surface">{aside}</aside>}
        {footer && <footer className="shrink-0 border-t border-stroke-2 bg-surface">{footer}</footer>}
      </div>
    </Ctx.Provider>
  )
}

/** Nút ☰ đặt trong header: thu gọn nav (màn rộng) hoặc mở drawer (màn hẹp) */
export function BongAppShellNavToggle({ className, label: labelProp }: { className?: string; label?: string }) {
  const tr = useT()
  const label = labelProp ?? tr('navToggle')
  const s = useAppShell()
  if (!s) return null
  return (
    <button
      type="button"
      aria-label={label}
      aria-controls={s.navId}
      aria-expanded={s.compact ? s.navOpen : !s.collapsed}
      onClick={s.toggleNav}
      className={cn('grid size-8 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent text-inherit hover:bg-black/10 focus-visible:ring-fluent', className)}
    >
      <BongIcon name="navigation" size={20} />
    </button>
  )
}

export interface NavItemProps {
  icon?: string
  label: string
  href?: string
  onClick?: () => void
  active?: boolean
  /** Số đếm bên phải (vd. thư chưa đọc) */
  count?: number
  /** Thụt lề cấp con */
  level?: number
  className?: string
}

/** Mục điều hướng kiểu thư mục Outlook — tự chuyển dạng icon + tooltip khi nav thu gọn */
export function BongNavItem({ icon, label, href, onClick, active, count, level = 0, className }: NavItemProps) {
  const s = useAppShell()
  const mini = !!s?.collapsed
  const Tag = href ? 'a' : 'button'
  const item = (
    <Tag
      {...(href ? { href } : { type: 'button' as const })}
      aria-current={active ? 'page' : undefined}
      aria-label={mini ? (count ? `${label} (${count})` : label) : undefined}
      onClick={() => {
        onClick?.()
        s?.compact && s.closeNav()
      }}
      className={cn(
        'relative box-border flex h-8 w-full cursor-pointer items-center gap-2.5 rounded border-0 bg-transparent font-sans text-300 text-fg no-underline hover:bg-hover focus-visible:ring-fluent',
        mini ? 'justify-center px-0' : 'px-2.5',
        active && "bg-selected font-semibold before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-sm before:bg-brand before:content-['']",
        className,
      )}
      style={mini ? undefined : { paddingInlineStart: 10 + level * 16 }}
    >
      {icon && <BongIcon name={icon} size={18} className={active ? 'text-brand' : 'text-fg-2'} />}
      {!mini && <span className="min-w-0 flex-1 truncate text-start">{label}</span>}
      {!mini && !!count && <span className="text-200 font-semibold text-brand-fg tabular-nums">{count}</span>}
      {mini && !!count && <span aria-hidden className="absolute end-1 top-1 size-1.5 rounded-full bg-brand" />}
    </Tag>
  )
  return mini ? <BongTooltip content={label} placement="right">{item}</BongTooltip> : item
}
