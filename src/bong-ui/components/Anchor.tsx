import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'

export interface AnchorItem {
  /** id của phần tử đích trên trang */
  id: string
  title: ReactNode
  children?: AnchorItem[]
}

export interface AnchorProps {
  items: AnchorItem[]
  /** Tiêu đề phía trên. Mặc định “Trên trang này”; null để ẩn */
  title?: ReactNode | null
  /** Vùng cuộn chứa nội dung (mặc định: cửa sổ / phần tử cuộn gần nhất của đích) */
  container?: HTMLElement | null
  /** Bù chiều cao header dính (px). Mặc định 16 */
  offset?: number
  /** Mục đang xem (điều khiển). Không truyền = tự theo dõi khi cuộn */
  activeId?: string
  onChange?: (id: string) => void
  className?: string
}

const flat = (items: AnchorItem[]): AnchorItem[] => items.flatMap((i) => [i, ...flat(i.children ?? [])])

function scrollParent(el: HTMLElement | null): HTMLElement | Window {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p
  }
  return window
}

/**
 * Mục lục bám theo vị trí cuộn (scrollspy) cho trang dài: bấm để cuộn mượt tới mục, mục đang xem được tô.
 * Nên đặt trong cột dính (sticky) bên phải.
 */
export function BongAnchor({ items, title, container, offset = 16, activeId: activeProp, onChange, className }: AnchorProps) {
  const t = useT()
  const [inner, setInner] = useState<string>(items[0]?.id ?? '')
  const active = activeProp ?? inner

  useEffect(() => {
    const ids = flat(items).map((i) => i.id)
    const first = document.getElementById(ids[0])
    const root = container ?? scrollParent(first)
    const onScroll = () => {
      const top = root instanceof Window ? 0 : root.getBoundingClientRect().top
      let cur = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top - top <= offset + 8) cur = id
      }
      // cuộn tới đáy: chọn mục cuối
      const atEnd = root instanceof Window ? innerHeight + scrollY >= document.documentElement.scrollHeight - 2 : root.scrollTop + root.clientHeight >= root.scrollHeight - 2
      if (atEnd) cur = ids[ids.length - 1]
      setInner((old) => {
        if (old !== cur) onChange?.(cur)
        return cur
      })
    }
    onScroll()
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
  }, [items, container, offset])

  const jump = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const root = container ?? scrollParent(el)
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const y = root instanceof Window ? el.getBoundingClientRect().top + scrollY - offset : el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - offset
    root.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
    history.replaceState(null, '', location.hash.startsWith('#/') ? location.hash : `#${id}`)
    setInner(id)
    onChange?.(id)
  }

  const render = (list: AnchorItem[], depth: number): ReactNode => (
    <ul className="m-0 list-none p-0">
      {list.map((it) => (
        <li key={it.id}>
          <a
            href={`#${it.id}`}
            aria-current={active === it.id ? 'location' : undefined}
            onClick={(e) => (e.preventDefault(), jump(it.id))}
            className={cn(
              '-ms-px block border-s-2 py-1 text-300 no-underline outline-none focus-visible:ring-fluent',
              active === it.id ? 'border-brand font-semibold text-brand-fg' : 'border-transparent text-fg-2 hover:border-stroke-accessible hover:text-fg',
            )}
            style={{ paddingInlineStart: 12 + depth * 12 }}
          >
            {it.title}
          </a>
          {it.children?.length ? render(it.children, depth + 1) : null}
        </li>
      ))}
    </ul>
  )

  return (
    <nav aria-label={typeof title === 'string' ? title : t('onThisPage')} className={cn('flex flex-col gap-2', className)}>
      {title !== null && <div className="text-200 font-semibold tracking-wide text-fg-3 uppercase">{title ?? t('onThisPage')}</div>}
      <div className="border-s border-stroke-2">{render(items, 0)}</div>
    </nav>
  )
}
