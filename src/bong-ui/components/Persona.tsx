import { useRef, useState, type ReactElement, type ReactNode } from 'react'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongAvatar, type AvatarProps } from './Avatar'
import { BongButton } from './Button'
import { BongIcon } from './Icon'

export interface PersonaProps {
  name: string
  /** Dòng phụ: chức danh, email… */
  secondary?: ReactNode
  /** Dòng thứ ba (chỉ size large) */
  tertiary?: ReactNode
  src?: string
  presence?: AvatarProps['presence']
  /** Hiện chữ trạng thái (Có mặt, Bận…) sau dòng phụ */
  showPresenceText?: boolean
  size?: 'small' | 'medium' | 'large'
  className?: string
}

const AV = { small: 24, medium: 32, large: 48 } as const

/** Avatar + tên + dòng phụ, kiểu người trong Outlook / Teams */
export function BongPersona({ name, secondary, tertiary, src, presence, showPresenceText, size = 'medium', className }: PersonaProps) {
  const t = useT()
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2', className)}>
      <BongAvatar name={name} src={src} size={AV[size]} presence={presence} />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={cn('truncate font-semibold text-fg', size === 'large' ? 'text-400' : 'text-300')}>{name}</span>
        {size !== 'small' && (secondary || (showPresenceText && presence)) && (
          <span className="truncate text-200 text-fg-3">
            {secondary}
            {showPresenceText && presence && <>{secondary ? ' · ' : ''}{t(`presence_${presence}` as never)}</>}
          </span>
        )}
        {size === 'large' && tertiary && <span className="truncate text-200 text-fg-3">{tertiary}</span>}
      </span>
    </span>
  )
}

export interface HoverCardProps {
  /** Phần tử kích hoạt: rê chuột hoặc focus bàn phím để mở */
  trigger: ReactElement<any>
  children: ReactNode
  /** Mở sau (ms). Mặc định 500 */
  delay?: number
  closeDelay?: number
  side?: 'top' | 'bottom' | 'left' | 'right'
  align?: 'start' | 'center' | 'end'
  width?: number | string
  className?: string
}

/** Thẻ nổi khi rê chuột / focus — cho xem nhanh thông tin, không thay cho hành động chính */
export function BongHoverCard({ trigger, children, delay = 500, closeDelay = 200, side = 'bottom', align = 'start', width = 300, className }: HoverCardProps) {
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Mở cả khi focus bằng bàn phím (không chỉ rê chuột), Esc đóng
  const focusProps = {
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.matches(':focus-visible')) return
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setOpen(true), Math.min(delay, 300))
    },
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      clearTimeout(timer.current)
      if (!(e.relatedTarget as HTMLElement | null)?.closest?.('[data-bong-hovercard]')) setOpen(false)
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => e.key === 'Escape' && open && (e.stopPropagation(), setOpen(false)),
  }
  return (
    <HoverCard open={open} onOpenChange={setOpen}>
      <HoverCardTrigger delay={delay} closeDelay={closeDelay} render={trigger} {...focusProps} />
      <HoverCardContent data-bong-hovercard="" side={side} align={align} style={{ width }} className={cn('border border-stroke-2 p-0 font-sans text-300 text-fg shadow-16', className)}>
        {children}
      </HoverCardContent>
    </HoverCard>
  )
}

export interface PersonCardInfo {
  name: string
  src?: string
  presence?: AvatarProps['presence']
  title?: string
  department?: string
  email?: string
  phone?: string
  location?: string
  /** Ghi chú trạng thái, vd “Nghỉ phép đến 02/01” */
  status?: string
}

/** Nội dung thẻ người: ảnh, chức danh, liên hệ, nút gửi email / gọi / sao chép email */
export function BongPersonCard({ person, actions }: { person: PersonCardInfo; actions?: ReactNode }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const row = (icon: string, content: ReactNode) => (
    <div className="flex items-center gap-2 text-300">
      <BongIcon name={icon} size={16} className="shrink-0 text-fg-3" />
      <span className="min-w-0 truncate">{content}</span>
    </div>
  )
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 p-4">
        <BongAvatar name={person.name} src={person.src} size={56} presence={person.presence} />
        <div className="min-w-0">
          <div className="truncate text-500 font-semibold">{person.name}</div>
          {person.title && <div className="truncate text-300 text-fg-2">{person.title}</div>}
          {(person.presence || person.status) && (
            <div className="truncate text-200 text-fg-3">
              {person.presence && t(`presence_${person.presence}` as never)}
              {person.status && <>{person.presence ? ' · ' : ''}{person.status}</>}
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-1 px-3">
        {person.email && <BongButton size="small" appearance="subtle" icon="mail" onClick={() => (location.href = `mailto:${person.email}`)}>{t('sendEmail')}</BongButton>}
        {person.phone && <BongButton size="small" appearance="subtle" icon="call" onClick={() => (location.href = `tel:${person.phone!.replace(/\s/g, '')}`)}>{t('call')}</BongButton>}
        {actions}
      </div>
      <div className="mt-2 flex flex-col gap-1.5 border-t border-stroke-2 px-4 py-3">
        {person.department && row('people', person.department)}
        {person.email &&
          row(
            'mail',
            <span className="flex items-center gap-1">
              <a href={`mailto:${person.email}`} className="truncate text-brand-fg no-underline hover:underline">{person.email}</a>
              <button
                type="button"
                aria-label={copied ? t('copied') : `${t('copy')} ${person.email}`}
                title={copied ? t('copied') : t('copy')}
                onClick={() => navigator.clipboard?.writeText(person.email!).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))}
                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-3 outline-none hover:bg-hover hover:text-fg focus-visible:ring-fluent"
              >
                <BongIcon name={copied ? 'checkmark' : 'copy'} size={14} />
              </button>
            </span>,
          )}
        {person.phone && row('call', person.phone)}
        {person.location && row('location', person.location)}
      </div>
    </div>
  )
}
