import { useEffect, useMemo, useState } from 'react'
import { useBong } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongDialog } from './Dialog'
import { BongIcon } from './Icon'
import { cn } from './tv'

export interface PreviewFile {
  name: string
  /** URL (http / blob:) hoặc File / Blob */
  src: string | Blob
  type?: string
  size?: number
}
export interface FilePreviewProps {
  files: PreviewFile[]
  /** Chỉ số file đang xem; null = đóng */
  index: number | null
  onIndexChange: (i: number | null) => void
}

const kindOf = (f: PreviewFile) => {
  const t = (f.type ?? (f.src instanceof Blob ? f.src.type : '')).toLowerCase()
  const n = f.name.toLowerCase()
  if (t.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp)$/.test(n)) return 'image'
  if (t === 'application/pdf' || n.endsWith('.pdf')) return 'pdf'
  if (t.startsWith('text/') || /\.(txt|csv|json|log|md|xml)$/.test(n)) return 'text'
  return 'other'
}
export const formatBytes = (b: number, locale = 'vi-VN') => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toLocaleString(locale, { maximumFractionDigits: 1 })} KB` : `${(b / 1048576).toLocaleString(locale, { maximumFractionDigits: 1 })} MB`)

/** Xem trước tệp đính kèm: ảnh (phóng to / xoay / vừa khung), PDF (trình xem của trình duyệt), văn bản / CSV; ← → chuyển tệp */
export function BongFilePreview({ files, index, onIndexChange }: FilePreviewProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const f = index === null ? null : files[index]
  const url = useMemo(() => (f ? (typeof f.src === 'string' ? f.src : URL.createObjectURL(f.src)) : ''), [f])
  useEffect(() => () => { if (f && typeof f.src !== 'string') URL.revokeObjectURL(url) }, [url, f])
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [text, setText] = useState<string | null>(null)
  const kind = f ? kindOf(f) : 'other'
  useEffect(() => {
    setZoom(1)
    setRot(0)
    setText(null)
    if (!f || kind !== 'text') return
    const ctrl = new AbortController()
    ;(f.src instanceof Blob ? f.src.text() : fetch(url, { signal: ctrl.signal }).then((r) => r.text()))
      .then((t) => setText(t.slice(0, 200_000)))
      .catch(() => setText(en ? '(Cannot read file)' : '(Không đọc được tệp)'))
    return () => ctrl.abort()
  }, [f, url, kind, en])
  const go = (d: number) => index !== null && files.length > 1 && onIndexChange((index + d + files.length) % files.length)
  const csv = f && kind === 'text' && /\.csv$/i.test(f.name) && text ? text.split(/\r?\n/).filter(Boolean).slice(0, 200).map((l) => l.split(/[,;](?=(?:[^"]*"[^"]*")*[^"]*$)/).map((c) => c.replace(/^"|"$/g, ''))) : null
  return (
    <BongDialog
      open={f !== null}
      onOpenChange={(o) => !o && onIndexChange(null)}
      size="large"
      scrollable={false}
      title={
        f && (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate">{f.name}</span>
            <span className="shrink-0 text-200 font-normal text-fg-3">
              {files.length > 1 && `${index! + 1}/${files.length}`}
              {f.size !== undefined && ` · ${formatBytes(f.size, locale)}`}
            </span>
          </span>
        )
      }
      headerActions={
        f && (
          <span className="flex items-center gap-0.5">
            {kind === 'image' && (
              <>
                <BongButton size="small" appearance="subtle" icon="subtract" aria-label={en ? 'Zoom out' : 'Thu nhỏ'} disabled={zoom <= 0.25} onClick={() => setZoom((z) => Math.max(0.25, z / 1.25))} />
                <button type="button" onClick={() => setZoom(1)} className="min-w-12 cursor-pointer border-0 bg-transparent font-sans text-200 text-fg-2 tabular-nums" aria-label={en ? 'Reset zoom' : 'Về 100%'}>{Math.round(zoom * 100)}%</button>
                <BongButton size="small" appearance="subtle" icon="add" aria-label={en ? 'Zoom in' : 'Phóng to'} disabled={zoom >= 5} onClick={() => setZoom((z) => Math.min(5, z * 1.25))} />
                <BongButton size="small" appearance="subtle" icon="refresh" aria-label={en ? 'Rotate' : 'Xoay 90°'} onClick={() => setRot((r) => (r + 90) % 360)} />
              </>
            )}
            <a href={url} download={f.name} aria-label={en ? 'Download' : 'Tải xuống'} className="grid size-6 place-items-center rounded text-fg-2 hover:bg-hover focus-visible:ring-fluent"><BongIcon name="download" size={16} /></a>
          </span>
        )
      }
    >
      {f && (
        <div
          className="relative flex h-[70vh] items-stretch gap-2"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' && !(e.target as HTMLElement).closest('iframe,pre')) (e.preventDefault(), go(1))
            if (e.key === 'ArrowLeft' && !(e.target as HTMLElement).closest('iframe,pre')) (e.preventDefault(), go(-1))
          }}
        >
          {files.length > 1 && <BongButton appearance="subtle" icon="chevron-left" aria-label={en ? 'Previous file' : 'Tệp trước'} onClick={() => go(-1)} className="self-center" />}
          <div className={cn('bong-scroll relative flex-1 overflow-auto rounded-md bg-surface-3', kind === 'image' && 'grid place-items-center')}>
            {kind === 'image' && (
              <img src={url} alt={f.name} style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }} className="max-h-full max-w-full origin-center object-contain transition-transform duration-150" onWheel={(e) => e.ctrlKey && (e.preventDefault(), setZoom((z) => Math.min(5, Math.max(0.25, z * (e.deltaY < 0 ? 1.1 : 0.9)))))} />
            )}
            {kind === 'pdf' && <iframe src={url} title={f.name} className="size-full border-0 bg-surface" />}
            {kind === 'text' &&
              (csv ? (
                <table className="w-full border-collapse bg-surface text-200">
                  <thead className="sticky top-0 bg-surface-2"><tr>{csv[0].map((h, i) => <th key={i} className="border border-stroke-2 px-2 py-1 text-start font-semibold">{h}</th>)}</tr></thead>
                  <tbody>{csv.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border border-stroke-2 px-2 py-1">{c}</td>)}</tr>)}</tbody>
                </table>
              ) : (
                <pre tabIndex={0} className="m-0 p-4 font-mono text-200 whitespace-pre-wrap">{text ?? '…'}</pre>
              ))}
            {kind === 'other' && (
              <div className="grid h-full place-items-center p-8 text-center">
                <div className="flex flex-col items-center gap-2">
                  <BongIcon name="document" size={40} className="text-fg-3" />
                  <div className="text-400 font-semibold">{en ? 'No preview available' : 'Không xem trước được loại tệp này'}</div>
                  <a href={url} download={f.name} className="text-300 text-brand-fg">{en ? 'Download to open' : 'Tải xuống để mở'}</a>
                </div>
              </div>
            )}
          </div>
          {files.length > 1 && <BongButton appearance="subtle" icon="chevron-right" aria-label={en ? 'Next file' : 'Tệp sau'} onClick={() => go(1)} className="self-center" />}
        </div>
      )}
    </BongDialog>
  )
}
