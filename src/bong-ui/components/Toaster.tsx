import { useT, BongPortal } from '../provider/BongProvider'
import { cx, toast, useToasts } from '../hooks'
import { BongIcon } from './Icon'

const ICON_COLOR = { info: 'var(--bong-brand)', success: 'var(--bong-success)', warning: '#f7630c', error: 'var(--bong-danger)' }
const POS = {
  'bottom-end': 'end-0 bottom-0 items-end',
  'top-end': 'end-0 top-0 items-end flex-col-reverse',
  bottom: 'left-1/2 bottom-0 -translate-x-1/2 items-center',
  top: 'left-1/2 top-0 -translate-x-1/2 items-center flex-col-reverse',
}

/** Đặt 1 lần ở App. Gọi toast.success(...) ở bất kỳ đâu. */
export function BongToaster({ position = 'bottom-end' }: { position?: keyof typeof POS }) {
  const tr = useT()
  const items = useToasts()
  if (typeof document === 'undefined') return null
  return <BongPortal>{
    <div aria-live="polite" className={cx('pointer-events-none fixed z-[var(--bong-z-toast)] flex flex-col gap-2 p-4 font-sans', POS[position])}>
      {items.map((t) => (
        <div
          key={t.id}
          role={t.intent === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto grid w-73 grid-cols-[auto_1fr_auto] gap-2 box-border rounded bg-surface p-3 text-fg shadow-8 animate-pop-in"
        >
          <BongIcon name={t.intent} size={20} style={{ color: ICON_COLOR[t.intent] }} />
          <div className="flex min-w-0 flex-col gap-0.5 pt-px">
            {t.title && <div className="text-300 font-semibold">{t.title}</div>}
            {t.message && <div className="text-300 break-words text-fg-2">{t.message}</div>}
            {t.action && (
              <button
                type="button"
                className="bong-link mt-1 self-start text-300"
                onClick={() => {
                  t.action!.onClick()
                  toast.dismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
          <button type="button" aria-label={tr('close')} onClick={() => toast.dismiss(t.id)} className="grid size-5 cursor-pointer place-items-center rounded border-0 bg-transparent p-0 text-fg-3 hover:bg-hover hover:text-fg">
            <BongIcon name="dismiss" size={16} />
          </button>
        </div>
      ))}
    </div>}</BongPortal>
}
