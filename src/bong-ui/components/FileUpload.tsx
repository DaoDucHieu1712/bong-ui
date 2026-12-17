import { useT } from '../provider/BongProvider'
import { useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { cx, useField, useLatest } from '../hooks'
import { BongButton } from './Button'
import { BongIcon } from './Icon'

export interface UploadFile {
  id: string
  name: string
  size: number
  type: string
  file?: File
  status: 'ready' | 'uploading' | 'done' | 'error'
  /** 0..1 */
  progress?: number
  error?: string
  /** URL sau khi upload xong */
  url?: string
}
export type UploadHandler = (file: File, onProgress: (p: number) => void) => Promise<string | void>

export interface FileUploadProps {
  value?: UploadFile[]
  onChange?: (files: UploadFile[]) => void
  /** vd: ".pdf,.docx,image/*" */
  accept?: string
  multiple?: boolean
  /** Dung lượng tối đa mỗi tệp (byte) */
  maxSize?: number
  maxFiles?: number
  /** Có thì tự upload ngay khi thêm tệp */
  upload?: UploadHandler
  variant?: 'dropzone' | 'button' | 'compact'
  title?: ReactNode
  hint?: string
  disabled?: boolean
  onAdd?: (files: UploadFile[]) => void
  onRemove?: (file: UploadFile) => void
  onReject?: (file: File, reason: string) => void
  className?: string
  ref?: Ref<{ pick(): void; addFiles(list: FileList | File[]): void }>
}

export const fmtSize = (b: number) => (b < 1024 ? `${b} B` : b < 1024 ** 2 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 ** 2).toFixed(1).replace('.', ',')} MB`)
function iconFor(f: UploadFile) {
  if (f.type.startsWith('image/')) return { name: 'eye', color: '#8764b8' }
  const ext = f.name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return { name: 'document', color: '#c50f1f' }
  if (['xls', 'xlsx', 'csv'].includes(ext)) return { name: 'data-bar', color: '#107c41' }
  if (['doc', 'docx'].includes(ext)) return { name: 'document', color: '#185abd' }
  if (['zip', 'rar', '7z'].includes(ext)) return { name: 'folder', color: '#ca5010' }
  return { name: 'attach', color: 'var(--bong-fg-3)' }
}
let seq = 0

export function BongFileUpload({
  value = [], onChange, accept, multiple = true, maxSize, maxFiles, upload, variant = 'dropzone', title, hint, disabled,
  onAdd, onRemove, onReject, className, ref,
}: FileUploadProps) {
  const tr = useT()
  const field = useField()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const depth = useRef(0)
  // danh sách mới nhất — nhiều tệp upload song song cùng cập nhật
  const latest = useRef(value)
  latest.current = value
  const emit = useLatest((next: UploadFile[]) => {
    latest.current = next
    onChange?.(next)
  })
  const autoHint =
    hint ??
    [accept && accept.split(',').map((s) => s.trim().replace(/^\./, '').toUpperCase()).join(', '), maxSize && tr('uploadMax', fmtSize(maxSize)), maxFiles && tr('uploadFiles', maxFiles)]
      .filter(Boolean)
      .join(' · ')
  const matches = (f: File) =>
    !accept ||
    accept.split(',').some((raw) => {
      const a = raw.trim().toLowerCase()
      if (a.startsWith('.')) return f.name.toLowerCase().endsWith(a)
      if (a.endsWith('/*')) return f.type.startsWith(a.slice(0, -1))
      return f.type === a
    })
  const patch = (id: string, p: Partial<UploadFile>) => emit.current(latest.current.map((f) => (f.id === id ? { ...f, ...p } : f)))
  const run = async (u: UploadFile) => {
    if (!u.file || !upload) return
    patch(u.id, { status: 'uploading', progress: 0, error: undefined })
    try {
      const url = await upload(u.file, (pr) => patch(u.id, { progress: Math.max(0, Math.min(1, pr)) }))
      patch(u.id, { status: 'done', progress: 1, url: url || undefined })
    } catch (err) {
      patch(u.id, { status: 'error', error: err instanceof Error ? err.message : tr('uploadFailed') })
    }
  }
  const addFiles = (list: FileList | File[]) => {
    if (disabled) return
    const acc: UploadFile[] = []
    let room = !multiple ? 1 : maxFiles ? maxFiles - latest.current.length : Infinity
    for (const f of Array.from(list)) {
      if (!matches(f)) { onReject?.(f, tr('uploadBadType')); continue }
      if (maxSize && f.size > maxSize) { onReject?.(f, tr('uploadTooBig', fmtSize(maxSize))); continue }
      if (room <= 0) { onReject?.(f, tr('uploadTooMany')); continue }
      room--
      acc.push({ id: `f${Date.now()}-${++seq}`, name: f.name, size: f.size, type: f.type, file: f, status: upload ? 'uploading' : 'ready', progress: 0 })
    }
    if (!acc.length) return
    emit.current(multiple ? [...latest.current, ...acc] : acc)
    onAdd?.(acc)
    if (upload) acc.forEach(run)
  }
  const pick = () => !disabled && input.current?.click()
  useImperativeHandle(ref, () => ({ pick, addFiles }))
  const dnd = {
    onDragEnter: (e: React.DragEvent) => {
      e.preventDefault()
      if (disabled || !e.dataTransfer.types.includes('Files')) return
      depth.current++
      setDragging(true)
    },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDragLeave: (e: React.DragEvent) => {
      e.preventDefault()
      if (--depth.current <= 0) {
        depth.current = 0
        setDragging(false)
      }
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      depth.current = 0
      setDragging(false)
      if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
    },
  }
  return (
    <div className={cx('flex flex-col gap-2 font-sans text-fg', className)}>
      <input
        ref={input}
        id={field?.id}
        type="file"
        tabIndex={-1}
        aria-label={tr('uploadAttach')}
        className="pointer-events-none absolute size-px opacity-0"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-describedby={field?.describedBy}
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      {variant === 'dropzone' ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled || undefined}
          onClick={pick}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick())}
          {...dnd}
          className={cx(
            'group/zone flex flex-col items-center gap-1.5 rounded-lg text-center transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
            disabled
              ? 'cursor-not-allowed border border-dashed border-stroke-disabled bg-disabled px-4 py-6 text-fg-disabled'
              : dragging
                ? 'cursor-pointer border-2 border-dashed border-brand bg-brand-subtle px-[15px] py-[23px]'
                : 'cursor-pointer border border-dashed border-stroke-accessible bg-surface-2 px-4 py-6 hover:border-fg-2 hover:bg-hover',
          )}
        >
          <span className={cx('grid size-10 place-items-center rounded-full', disabled ? 'bg-surface-4 text-fg-disabled' : dragging ? 'bg-brand text-fg-on-brand' : 'bg-brand-subtle text-brand-fg')}>
            <BongIcon name="upload" size={24} />
          </span>
          <span className="text-300 font-semibold">
            {title ?? tr('uploadDrop')} <span className="bong-link">{tr('uploadPick')}</span>
          </span>
          {autoHint && <span className="text-200 text-fg-3">{autoHint}</span>}
        </div>
      ) : (
        <div {...dnd} className={cx('flex items-center gap-3 rounded p-0.5', dragging && 'bg-brand-subtle outline-2 outline-brand outline-dashed')}>
          <BongButton icon="attach" size={variant === 'compact' ? 'small' : 'medium'} disabled={disabled} onClick={pick}>{title ?? tr('uploadAttach')}</BongButton>
          {autoHint && <span className="text-200 text-fg-3">{autoHint}</span>}
        </div>
      )}
      {value.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {value.map((f) => {
            const ic = iconFor(f)
            return (
              <li key={f.id} className={cx('flex items-center gap-2.5 rounded border py-2 ps-2.5 pe-1 animate-pop-in', f.status === 'error' ? 'border-danger-stroke bg-danger-bg' : 'border-stroke-2 bg-surface')}>
                <span className="grid size-8 shrink-0 place-items-center rounded bg-surface-3" style={{ color: ic.color }}><BongIcon name={ic.name} size={20} /></span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {f.url ? (
                    <a href={f.url} target="_blank" rel="noopener" className="bong-link block truncate text-300">{f.name}</a>
                  ) : (
                    <span title={f.name} className="block truncate text-300">{f.name}</span>
                  )}
                  <div className="flex items-center gap-1 text-200 text-fg-3">
                    <span>{fmtSize(f.size)}</span>
                    {f.status === 'uploading' && <><span>·</span><span>{tr('uploading', Math.round((f.progress ?? 0) * 100))}</span></>}
                    {f.status === 'done' && <><span>·</span><span className="inline-flex items-center gap-0.5 text-success"><BongIcon name="checkmark" size={12} strokeWidth={2} /> {tr('uploaded')}</span></>}
                    {f.status === 'error' && <><span>·</span><span className="text-danger">{f.error}</span></>}
                  </div>
                  {f.status === 'uploading' && (
                    <div className="mt-1 h-0.5 overflow-hidden rounded-sm bg-surface-4">
                      <span className="block h-full bg-brand transition-[width] duration-200" style={{ width: `${(f.progress ?? 0) * 100}%` }} />
                    </div>
                  )}
                </div>
                {f.status === 'error' && upload && <BongButton appearance="subtle" size="small" icon="refresh" aria-label={tr('retry')} onClick={() => run(f)} />}
                <BongButton
                  appearance="subtle"
                  size="small"
                  icon="dismiss"
                  aria-label={tr('removeItem', f.name)}
                  disabled={disabled}
                  onClick={() => {
                    emit.current(latest.current.filter((x) => x.id !== f.id))
                    onRemove?.(f)
                  }}
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
