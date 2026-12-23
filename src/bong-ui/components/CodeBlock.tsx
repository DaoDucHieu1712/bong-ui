import { useMemo, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'

// ─────────── Sao chép
export interface CopyButtonProps {
  /** Nội dung cần sao chép (hoặc hàm trả về) */
  text: string | (() => string)
  /** Nhãn hiển thị cạnh icon; bỏ trống = chỉ icon */
  children?: ReactNode
  /** Nhãn cho trình đọc màn hình khi chỉ có icon */
  label?: string
  size?: 'small' | 'medium'
  appearance?: 'subtle' | 'outline'
  onCopied?: () => void
  className?: string
}

/** Nút sao chép: đổi sang dấu tích + “Đã sao chép” 1,5 giây, thông báo cho trình đọc màn hình */
export function BongCopyButton({ text, children, label, size = 'small', appearance = 'subtle', onCopied, className }: CopyButtonProps) {
  const t = useT()
  const [done, setDone] = useState(false)
  const copy = async () => {
    const s = typeof text === 'function' ? text() : text
    try {
      await navigator.clipboard.writeText(s)
    } catch {
      // trình duyệt chặn Clipboard API (http, iframe): dùng cách cũ
      const ta = Object.assign(document.createElement('textarea'), { value: s, style: 'position:fixed;opacity:0' })
      document.body.append(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setDone(true)
    onCopied?.()
    setTimeout(() => setDone(false), 1500)
  }
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={children ? undefined : done ? t('copied') : label ?? t('copy')}
      title={done ? t('copied') : label ?? t('copy')}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md font-sans font-semibold outline-none focus-visible:ring-fluent',
        size === 'small' ? 'h-7 px-1.5 text-200' : 'h-8 px-2 text-300',
        !children && (size === 'small' ? 'w-7 justify-center px-0' : 'w-8 justify-center px-0'),
        appearance === 'outline' ? 'border border-stroke bg-surface text-fg hover:bg-hover' : 'border-0 bg-transparent text-fg-2 hover:bg-hover hover:text-fg',
        done && 'text-success',
        className,
      )}
    >
      <BongIcon name={done ? 'checkmark' : 'copy'} size={size === 'small' ? 14 : 16} />
      {children && <span>{done ? t('copied') : children}</span>}
      <span role="status" className="sr-only">{done ? t('copied') : ''}</span>
    </button>
  )
}

// ─────────── Khối mã
export interface CodeBlockProps {
  code: string
  /** Ngôn ngữ để tô màu cơ bản: ts / js / json / html / css / bash / sql / cs / plain */
  language?: 'ts' | 'tsx' | 'js' | 'json' | 'html' | 'css' | 'bash' | 'sql' | 'cs' | 'plain'
  /** Tên tệp hiện ở thanh tiêu đề */
  title?: string
  lineNumbers?: boolean
  /** Dòng tô sáng (đánh số từ 1) */
  highlight?: number[]
  /** Chiều cao tối đa, cuộn khi dài hơn */
  maxHeight?: number
  /** Ngắt dòng dài thay vì cuộn ngang */
  wrap?: boolean
  copyable?: boolean
  className?: string
}

type Tok = { t: 'kw' | 'str' | 'num' | 'com' | 'fn' | 'tag' | 'attr' | 'punct' | 'txt'; v: string }
const KW: Record<string, string> = {
  js: 'const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of this null undefined true false void yield static get set',
  cs: 'using namespace class public private protected internal static readonly async await return if else for foreach while new var void string int bool decimal long double true false null this base override virtual interface record get set init where select from in',
  sql: 'select from where and or not insert into values update set delete join left right inner outer on group by order having as distinct limit offset top create table alter drop index null is like between case when then else end union all exists',
  bash: 'if then else fi for do done while case esac function export cd echo npm npx git pnpm yarn sudo cat ls rm mkdir cp mv',
}

/** Tô màu đơn giản bằng regex (không thư viện ngoài) — đủ cho đoạn mã ngắn trong tài liệu, cấu hình, API key */
function tokenize(code: string, lang: string): Tok[] {
  if (lang === 'plain') return [{ t: 'txt', v: code }]
  if (lang === 'html') {
    const out: Tok[] = []
    const re = /(<!--[\s\S]*?-->)|(<\/?)([\w-]+)|([\w-:@]+)(=)("[^"]*"|'[^']*')|(\/?>)/g
    let last = 0
    for (let m; (m = re.exec(code)); ) {
      if (m.index > last) out.push({ t: 'txt', v: code.slice(last, m.index) })
      if (m[1]) out.push({ t: 'com', v: m[1] })
      else if (m[3]) out.push({ t: 'punct', v: m[2] }, { t: 'tag', v: m[3] })
      else if (m[4]) out.push({ t: 'attr', v: m[4] }, { t: 'punct', v: m[5] }, { t: 'str', v: m[6] })
      else out.push({ t: 'punct', v: m[7] })
      last = re.lastIndex
    }
    if (last < code.length) out.push({ t: 'txt', v: code.slice(last) })
    return out
  }
  const kws = new Set((KW[lang === 'ts' || lang === 'tsx' || lang === 'json' ? 'js' : lang] ?? '').split(' ').concat(lang === 'ts' || lang === 'tsx' ? ['type', 'interface', 'enum', 'as', 'keyof', 'readonly', 'implements', 'satisfies'] : []))
  const comment = lang === 'sql' ? '--[^\\n]*' : lang === 'bash' ? '#[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/'
  const re = new RegExp(`(${comment})|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|(\\b\\d[\\d_.]*\\b)|([A-Za-z_$][\\w$]*)(?=\\s*\\()|([A-Za-z_$][\\w$]*)|([{}()[\\];,.:=<>+\\-*/!?&|%])`, 'g')
  const out: Tok[] = []
  let last = 0
  for (let m; (m = re.exec(code)); ) {
    if (m.index > last) out.push({ t: 'txt', v: code.slice(last, m.index) })
    if (m[1]) out.push({ t: 'com', v: m[1] })
    else if (m[2]) out.push({ t: lang === 'json' && /^\s*:/.test(code.slice(re.lastIndex)) ? 'attr' : 'str', v: m[2] })
    else if (m[3]) out.push({ t: 'num', v: m[3] })
    else if (m[4]) out.push({ t: kws.has(m[4]) || (lang === 'sql' && kws.has(m[4].toLowerCase())) ? 'kw' : 'fn', v: m[4] })
    else if (m[5]) out.push({ t: kws.has(m[5]) || (lang === 'sql' && kws.has(m[5].toLowerCase())) ? 'kw' : 'txt', v: m[5] })
    else out.push({ t: 'punct', v: m[6] })
    last = re.lastIndex
  }
  if (last < code.length) out.push({ t: 'txt', v: code.slice(last) })
  return out
}

const TOK_CLS: Record<Tok['t'], string> = {
  kw: 'text-[var(--bong-code-kw,#8250df)]',
  str: 'text-[var(--bong-code-str,#0a7a3d)]',
  num: 'text-[var(--bong-code-num,#b35900)]',
  com: 'text-fg-3 italic',
  fn: 'text-[var(--bong-code-fn,#0b62b8)]',
  tag: 'text-[var(--bong-code-fn,#0b62b8)]',
  attr: 'text-[var(--bong-code-attr,#9a3412)]',
  punct: 'text-fg-2',
  txt: '',
}

/** Khối mã có tô màu cơ bản, số dòng, dòng tô sáng, nút sao chép */
export function BongCodeBlock({ code, language = 'ts', title, lineNumbers, highlight = [], maxHeight, wrap, copyable = true, className }: CodeBlockProps) {
  const t = useT()
  const lines = useMemo(() => {
    // tách token theo dòng
    const toks = tokenize(code.replace(/\n$/, ''), language)
    const rows: Tok[][] = [[]]
    for (const tk of toks) {
      const parts = tk.v.split('\n')
      parts.forEach((p, i) => {
        if (i) rows.push([])
        if (p) rows[rows.length - 1].push({ t: tk.t, v: p })
      })
    }
    return rows
  }, [code, language])
  const hl = new Set(highlight)
  return (
    <div data-bong-code className={cn('group/code relative overflow-hidden rounded-md border border-stroke-2 bg-surface-2', className)}>
      {(title || copyable) && title && (
        <div className="flex items-center gap-2 border-b border-stroke-2 px-3 py-1">
          <BongIcon name="code" size={14} className="text-fg-3" />
          <span className="flex-1 truncate font-mono text-200 text-fg-2">{title}</span>
          <span className="text-100 font-semibold text-fg-3 uppercase">{language !== 'plain' && language}</span>
          {copyable && <BongCopyButton text={code} label={t('copyCode')} />}
        </div>
      )}
      {copyable && !title && <BongCopyButton text={code} label={t('copyCode')} appearance="outline" className="absolute top-2 right-2 z-10 opacity-0 transition-opacity group-hover/code:opacity-100 focus-visible:opacity-100" />}
      <pre
        tabIndex={0}
        className={cn('bong-scroll m-0 overflow-auto py-2.5 font-mono text-[13px] leading-[1.6] text-fg outline-none focus-visible:ring-fluent focus-visible:ring-inset', wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre')}
        style={{ maxHeight }}
      >
        <code>
          {lines.map((row, i) => (
            <span key={i} className={cn('flex px-3', hl.has(i + 1) && 'bg-[color-mix(in_srgb,var(--bong-warning)_14%,transparent)] shadow-[inset_3px_0_0_var(--bong-warning)]')}>
              {lineNumbers && <span aria-hidden className="me-4 inline-block w-[2ch] shrink-0 text-end text-fg-4 select-none">{i + 1}</span>}
              <span className="min-w-0">
                {row.length ? row.map((tk, j) => <span key={j} className={TOK_CLS[tk.t]}>{tk.v}</span>) : '\u200b'}
              </span>
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
