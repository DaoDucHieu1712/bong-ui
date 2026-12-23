import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import { BongPopover } from './Popover'
import { BongTooltip } from './Tooltip'

// ─────────── Link
export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** subtle: màu chữ thường, chỉ gạch chân khi rê · default: màu brand */
  appearance?: 'default' | 'subtle'
  /** Trong đoạn văn: luôn gạch chân để không chỉ dựa vào màu */
  inline?: boolean
  /** Mở tab mới + icon ↗ + báo cho trình đọc màn hình. Mặc định: tự nhận khi href là http(s) khác domain */
  external?: boolean
  disabled?: boolean
  children: ReactNode
}

/** Liên kết kiểu Fluent. Dùng cho điều hướng; hành động trên trang thì dùng BongButton appearance="transparent" */
export function BongLink({ appearance = 'default', inline, external, disabled, className, children, href, target, rel, ...rest }: LinkProps) {
  const t = useT()
  const isExt = external ?? (!!href && /^https?:\/\//.test(href) && typeof location !== 'undefined' && !href.startsWith(location.origin))
  return (
    <a
      href={disabled ? undefined : href}
      aria-disabled={disabled || undefined}
      target={isExt ? target ?? '_blank' : target}
      rel={isExt ? rel ?? 'noopener noreferrer' : rel}
      className={cn(
        'cursor-pointer rounded-sm underline-offset-2 outline-none focus-visible:ring-fluent',
        appearance === 'subtle' ? 'text-fg hover:text-fg' : 'text-brand-fg hover:text-brand-fg',
        inline ? 'underline' : 'no-underline hover:underline',
        disabled && 'pointer-events-none cursor-default text-fg-disabled no-underline',
        className,
      )}
      {...rest}
    >
      {children}
      {isExt && (
        <>
          <BongIcon name="open-external" size={12} className="ms-0.5 inline align-[-1px]" />
          <span className="sr-only"> {t('newTab')}</span>
        </>
      )}
    </a>
  )
}

// ─────────── InfoTip
export interface InfoTipProps {
  /** Nội dung giải thích */
  content: ReactNode
  /** Nhãn trường được giải thích — nút đọc “Thông tin thêm: <label>” */
  label?: string
  /** tooltip: rê / focus để xem (nội dung ngắn, chỉ chữ) · popover: bấm để mở (có thể chứa liên kết) */
  mode?: 'tooltip' | 'popover'
  size?: 'small' | 'medium'
  className?: string
}

/** Icon ⓘ cạnh nhãn để giải thích thêm (InfoLabel của Fluent) */
export function BongInfoTip({ content, label, mode = 'tooltip', size = 'small', className }: InfoTipProps) {
  const t = useT()
  const btn = (
    <button
      type="button"
      aria-label={label ? `${t('moreInfo')}: ${label}` : t('moreInfo')}
      className={cn('inline-grid shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 align-middle text-fg-3 outline-none hover:text-brand-fg focus-visible:ring-fluent', size === 'small' ? 'size-5' : 'size-6', className)}
    >
      <BongIcon name="info" size={size === 'small' ? 14 : 16} />
    </button>
  )
  if (mode === 'popover')
    return (
      <BongPopover trigger={btn} width={280} trapFocus={false} arrow>
        <div className="text-300 text-fg-2">{content}</div>
      </BongPopover>
    )
  return <BongTooltip content={content}>{btn}</BongTooltip>
}

// ─────────── Kbd
export interface KbdProps {
  /** Một phím ('Ctrl') hoặc tổ hợp ('Ctrl+Shift+K' / ['⌘', 'K']) */
  keys: string | string[]
  size?: 'small' | 'medium'
  className?: string
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const MAC: Record<string, string> = { Ctrl: '⌘', Mod: '⌘', Alt: '⌥', Shift: '⇧', Enter: '↩', Backspace: '⌫' }

/** Hiển thị phím tắt. 'Mod' tự đổi thành ⌘ trên Mac, Ctrl trên Windows / Linux */
export function BongKbd({ keys, size = 'small', className }: KbdProps) {
  const list = (Array.isArray(keys) ? keys : keys.split('+')).map((k) => k.trim()).map((k) => (k === 'Mod' ? (isMac ? '⌘' : 'Ctrl') : isMac ? MAC[k] ?? k : k))
  return (
    <span className={cn('inline-flex items-center gap-0.5 align-middle', className)}>
      {list.map((k, i) => (
        <kbd
          key={i}
          className={cn(
            'inline-flex min-w-[1.6em] items-center justify-center rounded border border-b-2 border-stroke bg-surface px-1 font-sans font-semibold text-fg-2',
            size === 'small' ? 'h-5 text-100' : 'h-6 text-200',
          )}
        >
          {k}
        </kbd>
      ))}
    </span>
  )
}
