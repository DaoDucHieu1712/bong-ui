import { createPortal } from 'react-dom'
import { PortalContainerContext } from '@/lib/portal'
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { fill, UI_MESSAGES, type UiMessages } from '../core/locale'

export type BongTheme = 'light' | 'dark' | 'high-contrast' | 'system'
export type BongDensity = 'comfortable' | 'compact'

export interface BongContextValue {
  locale: string
  messages: UiMessages
  /** Theme đã resolve (system → light/dark) */
  theme: Exclude<BongTheme, 'system'>
  dir: 'ltr' | 'rtl'
  density: BongDensity
  /** Nơi gắn popup / dialog — nằm trong Provider để nhận theme, dir, density */
  portal: HTMLElement | null
  t: (key: keyof UiMessages, ...args: (string | number)[]) => string
}

const defaultCtx: BongContextValue = {
  locale: 'vi-VN',
  messages: UI_MESSAGES['vi-VN'],
  theme: 'light',
  dir: 'ltr',
  density: 'comfortable',
  portal: null,
  t: (k, ...a) => fill(UI_MESSAGES['vi-VN'][k] ?? String(k), ...a),
}
const Ctx = createContext<BongContextValue>(defaultCtx)

/** Cấu hình hiện tại (dùng được cả khi không có Provider — mặc định vi-VN, sáng) */
export const useBong = () => useContext(Ctx)
/** Hàm dịch chuỗi giao diện */
export const useT = () => useContext(Ctx).t
/** Nơi gắn portal: vùng của Provider, hoặc document.body */
export const usePortalTarget = () => useContext(Ctx).portal ?? (typeof document === 'undefined' ? null : document.body)

const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
const mqHC = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(forced-colors: active), (prefers-contrast: more)') : null
const subscribeScheme = (cb: () => void) => {
  mq?.addEventListener('change', cb)
  mqHC?.addEventListener('change', cb)
  return () => (mq?.removeEventListener('change', cb), mqHC?.removeEventListener('change', cb))
}
const systemTheme = (): Exclude<BongTheme, 'system'> => (mqHC?.matches ? 'high-contrast' : mq?.matches ? 'dark' : 'light')

export interface BongProviderProps {
  locale?: string
  /** Ghi đè một phần chuỗi giao diện */
  messages?: Partial<UiMessages>
  theme?: BongTheme
  dir?: 'ltr' | 'rtl'
  density?: BongDensity
  /**
   * 'document' (mặc định): áp theme / dir / density lên <html> — popup ở body cũng nhận.
   * 'local': chỉ áp trong vùng Provider (vd. xem trước theme trong 1 khung) — popup gắn vào vùng này.
   */
  scope?: 'document' | 'local'
  className?: string
  children?: ReactNode
}

/** Cấu hình chung cho BongUI: ngôn ngữ, theme (sáng / tối / tương phản cao / theo hệ thống), hướng chữ, mật độ */
export function BongProvider({ locale = 'vi-VN', messages, theme = 'light', dir = 'ltr', density = 'comfortable', scope = 'document', className, children }: BongProviderProps) {
  const sys = useSyncExternalStore(subscribeScheme, systemTheme, () => 'light' as const)
  const resolved = theme === 'system' ? sys : theme
  const portalRef = useRef<HTMLDivElement>(null)
  const [portal, setPortal] = useState<HTMLElement | null>(null)
  useEffect(() => setPortal(scope === 'local' ? portalRef.current : null), [scope])
  useEffect(() => {
    if (scope !== 'document') return
    const html = document.documentElement
    const prev = { theme: html.dataset.bongTheme, density: html.dataset.bongDensity, dir: html.dir, lang: html.lang }
    html.dataset.bongTheme = resolved
    html.dataset.bongDensity = density
    html.dir = dir
    html.lang = locale
    html.style.colorScheme = resolved === 'light' ? 'light' : 'dark'
    return () => {
      if (prev.theme) html.dataset.bongTheme = prev.theme
      else delete html.dataset.bongTheme
      if (prev.density) html.dataset.bongDensity = prev.density
      else delete html.dataset.bongDensity
      html.dir = prev.dir
      html.lang = prev.lang
      html.style.colorScheme = ''
    }
  }, [scope, resolved, density, dir, locale])
  const value = useMemo<BongContextValue>(() => {
    const base = UI_MESSAGES[locale] ?? UI_MESSAGES[locale.split('-')[0] === 'en' ? 'en-US' : 'vi-VN']
    const msgs = { ...base, ...messages } as UiMessages
    return { locale, messages: msgs, theme: resolved, dir, density, portal, t: (k, ...a) => fill(msgs[k] ?? String(k), ...a) }
  }, [locale, messages, resolved, dir, density, portal])
  if (scope === 'local')
    return (
      <Ctx.Provider value={value}>
        <PortalContainerContext.Provider value={portal}>
        <div data-bong-theme={resolved} data-bong-density={density} dir={dir} lang={locale} className={className} style={{ colorScheme: resolved === 'light' ? 'light' : 'dark' }}>
          {children}
          <div ref={portalRef} data-bong-portal="" />
        </div>
        </PortalContainerContext.Provider>
      </Ctx.Provider>
    )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Gắn nội dung nổi vào vùng portal của Provider (hoặc body) */
export function BongPortal({ children }: { children: ReactNode }) {
  const target = usePortalTarget()
  return target ? createPortal(children, target) : null
}
