import { useEffect, useRef, useState } from 'react'
import { htmlToText, safeHref, sanitizeHtml } from '../core/sanitize'
import { useField } from '../hooks'
import { useBong } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import { cn } from './tv'

export interface RichTextProps {
  /** HTML đã lọc */
  value: string
  onChange: (html: string) => void
  placeholder?: string
  /** Giới hạn số ký tự (tính trên văn bản thuần) */
  maxLength?: number
  minHeight?: number
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  onBlur?: () => void
  id?: string
  'aria-label'?: string
  className?: string
}

type Cmd = { cmd: string; arg?: string; icon?: string; text?: string; label: [string, string]; key?: string; tag?: string }
const TOOLS: (Cmd | '|')[] = [
  { cmd: 'bold', text: 'B', label: ['Đậm', 'Bold'], key: 'Ctrl+B', tag: 'STRONG' },
  { cmd: 'italic', text: 'I', label: ['Nghiêng', 'Italic'], key: 'Ctrl+I', tag: 'EM' },
  { cmd: 'underline', text: 'U', label: ['Gạch chân', 'Underline'], key: 'Ctrl+U', tag: 'U' },
  { cmd: 'strikeThrough', text: 'S', label: ['Gạch ngang', 'Strikethrough'], tag: 'S' },
  '|',
  { cmd: 'formatBlock', arg: 'H3', text: 'H', label: ['Tiêu đề', 'Heading'], tag: 'H3' },
  { cmd: 'insertUnorderedList', text: '•', label: ['Danh sách chấm', 'Bulleted list'], tag: 'UL' },
  { cmd: 'insertOrderedList', text: '1.', label: ['Danh sách số', 'Numbered list'], tag: 'OL' },
  { cmd: 'formatBlock', arg: 'BLOCKQUOTE', text: '❝', label: ['Trích dẫn', 'Quote'], tag: 'BLOCKQUOTE' },
  '|',
  { cmd: 'createLink', icon: 'link', label: ['Chèn liên kết', 'Insert link'], key: 'Ctrl+K', tag: 'A' },
  { cmd: 'removeFormat', icon: 'dismiss', label: ['Xoá định dạng', 'Clear formatting'] },
]

/**
 * Ô soạn thảo văn bản có định dạng (contentEditable) — đầu ra luôn qua sanitizeHtml (allowlist),
 * dán từ Word / web cũng được lọc. Thanh công cụ là role="toolbar" (← → di chuyển giữa nút).
 */
export function BongRichText({ value, onChange, placeholder, maxLength, minHeight = 120, disabled, readOnly, invalid, onBlur, id: idProp, className, ...aria }: RichTextProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en') ? 1 : 0
  const field = useField()
  const id = idProp ?? field?.id
  const ed = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const last = useRef(value)
  const [active, setActive] = useState<Set<string>>(new Set())
  const [len, setLen] = useState(() => htmlToText(value).length)
  const [focusIdx, setFocusIdx] = useState(0)
  useEffect(() => {
    if (ed.current && value !== last.current) {
      ed.current.innerHTML = sanitizeHtml(value)
      last.current = value
      setLen(htmlToText(value).length)
    }
  }, [value])
  useEffect(() => {
    if (ed.current && !ed.current.innerHTML) ed.current.innerHTML = sanitizeHtml(value)
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p')
    } catch {
      /* trình duyệt cũ */
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const emit = () => {
    if (!ed.current) return
    const clean = sanitizeHtml(ed.current.innerHTML)
    const empty = !htmlToText(clean)
    last.current = empty ? '' : clean
    setLen(htmlToText(clean).length)
    onChange(last.current)
  }
  const refreshState = () => {
    const sel = document.getSelection()
    if (!sel?.anchorNode || !ed.current?.contains(sel.anchorNode)) return
    const s = new Set<string>()
    let n: Node | null = sel.anchorNode
    while (n && n !== ed.current) {
      if (n.nodeType === 1) s.add((n as Element).tagName)
      n = n.parentNode
    }
    if (s.has('B')) s.add('STRONG')
    if (s.has('I')) s.add('EM')
    setActive(s)
  }
  useEffect(() => {
    document.addEventListener('selectionchange', refreshState)
    return () => document.removeEventListener('selectionchange', refreshState)
  })
  const exec = (t: Cmd) => {
    ed.current?.focus()
    if (t.cmd === 'createLink') {
      const url = window.prompt(en ? 'Link URL (https://…)' : 'Địa chỉ liên kết (https://…)', 'https://')
      const safe = safeHref(url)
      if (!safe) return
      document.execCommand('createLink', false, safe)
    } else if (t.cmd === 'formatBlock') {
      document.execCommand('formatBlock', false, active.has(t.tag!) ? 'P' : t.arg!)
    } else document.execCommand(t.cmd, false, t.arg)
    emit()
    refreshState()
  }
  const buttons = TOOLS.filter((t): t is Cmd => t !== '|')
  const over = maxLength !== undefined && len > maxLength
  const ro = disabled || readOnly
  return (
    <div
      className={cn(
        'flex flex-col rounded-md border border-stroke bg-surface font-sans text-fg hover:border-stroke-hover focus-within:border-brand focus-within:shadow-[inset_0_-1px_0_var(--bong-brand)]',
        (invalid || field?.invalid || over) && 'border-danger hover:border-danger focus-within:border-danger',
        disabled && 'border-stroke-disabled bg-surface-2 text-fg-disabled',
        className,
      )}
    >
      {!ro && (
        <div
          ref={bar}
          role="toolbar"
          aria-label={en ? 'Formatting' : 'Định dạng'}
          aria-controls={id}
          className="flex flex-wrap items-center gap-0.5 border-b border-stroke-2 p-1"
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return
            e.preventDefault()
            const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
            const d = (e.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
            const i = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (focusIdx + d + buttons.length) % buttons.length
            setFocusIdx(i)
            bar.current?.querySelectorAll<HTMLButtonElement>('button')[i]?.focus()
          }}
        >
          {TOOLS.map((t, k) => {
            if (t === '|') return <span key={k} aria-hidden className="mx-1 h-4 w-px bg-stroke-2" />
            const i = buttons.indexOf(t)
            const on = !!t.tag && active.has(t.tag)
            const toggle = !['createLink', 'removeFormat'].includes(t.cmd)
            return (
              <button
                key={k}
                type="button"
                tabIndex={i === focusIdx ? 0 : -1}
                aria-pressed={toggle ? on : undefined}
                title={t.label[en] + (t.key ? ` (${t.key})` : '')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => (setFocusIdx(i), exec(t))}
                className={cn(
                  'grid size-7 cursor-pointer place-items-center rounded border-0 bg-transparent font-sans text-300 text-fg-2 hover:bg-hover hover:text-fg focus-visible:ring-fluent',
                  on && 'bg-brand-subtle text-brand-fg',
                  t.cmd === 'bold' && 'font-bold',
                  t.cmd === 'italic' && 'italic',
                  t.cmd === 'underline' && 'underline',
                  t.cmd === 'strikeThrough' && 'line-through',
                )}
              >
                {t.icon ? <BongIcon name={t.icon as any} size={16} /> : <span aria-hidden>{t.text}</span>}
                <span className="sr-only">{t.label[en] + (t.key ? ` (${t.key})` : '')}</span>
              </button>
            )
          })}
        </div>
      )}
      <div
        ref={ed}
        id={id}
        role="textbox"
        aria-multiline
        aria-label={aria['aria-label']}
        aria-labelledby={aria['aria-label'] ? undefined : field?.labelId}
        aria-describedby={field?.describedBy}
        aria-invalid={invalid || field?.invalid || over || undefined}
        aria-readonly={ro || undefined}
        aria-placeholder={placeholder}
        contentEditable={!ro}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emit}
        onBlur={() => (emit(), onBlur?.())}
        onPaste={(e) => {
          e.preventDefault()
          const html = e.clipboardData.getData('text/html')
          const txt = e.clipboardData.getData('text/plain')
          const clean = html ? sanitizeHtml(html) : txt.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!).replace(/\n/g, '<br>')
          document.execCommand('insertHTML', false, clean)
          emit()
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') (e.preventDefault(), exec(buttons.find((b) => b.cmd === 'createLink')!))
        }}
        style={{ minHeight }}
        className={cn(
          'bong-richtext bong-scroll max-h-[480px] overflow-y-auto px-3 py-2 text-300 leading-5 outline-none',
          'empty:before:pointer-events-none empty:before:text-fg-4 empty:before:content-[attr(data-placeholder)]',
          '[&_a]:text-brand-fg [&_a]:underline [&_blockquote]:my-1 [&_blockquote]:border-s-2 [&_blockquote]:border-stroke [&_blockquote]:ps-3 [&_blockquote]:text-fg-2 [&_code]:rounded [&_code]:bg-surface-3 [&_code]:px-1 [&_h3]:my-1.5 [&_h3]:text-400 [&_h3]:font-semibold [&_h4]:font-semibold [&_ol]:my-1 [&_ol]:ps-6 [&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal',
        )}
      />
      {maxLength !== undefined && (
        <div className={cn('px-3 pb-1 text-end text-200', over ? 'text-danger' : 'text-fg-3')} aria-live="polite">
          {len.toLocaleString(locale)}/{maxLength.toLocaleString(locale)}
        </div>
      )}
    </div>
  )
}
