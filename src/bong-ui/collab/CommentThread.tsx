import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { BongAvatar } from '../components/Avatar'
import { BongButton } from '../components/Button'
import { BongListboxPopup, type ListItem } from '../components/Listbox'
import { cn } from '../components/tv'
import { useBong } from '../provider/BongProvider'
import { fold, mentionIds, mentionQuery, parseMentions, relativeTime, type MentionPerson } from './text'

export interface CommentItem {
  id: string
  author: { id: string; name: string }
  /** Văn bản có mention dạng @[Tên](id) */
  text: string
  createdAt: Date
  editedAt?: Date
  replies?: CommentItem[]
}
export interface CommentThreadProps {
  comments: CommentItem[]
  currentUser: { id: string; name: string }
  /** Danh sách người có thể nhắc (@) — mảng, hoặc hàm tìm từ server */
  people: MentionPerson[] | ((q: string, signal: AbortSignal) => Promise<MentionPerson[]>)
  /** Thêm bình luận / trả lời; mentions = id người được nhắc (để gửi thông báo) */
  onAdd: (text: string, mentions: string[], parentId?: string) => void | Promise<void>
  onEdit?: (id: string, text: string, mentions: string[]) => void | Promise<void>
  onDelete?: (id: string) => void
  readOnly?: boolean
  /** Ngày giờ hiện tại (test) */
  now?: Date
  emptyText?: ReactNode
  className?: string
}

function MentionText({ text }: { text: string }) {
  return (
    <>
      {parseMentions(text).map((p, i) =>
        p.type === 'text' ? (
          <span key={i}>{p.text}</span>
        ) : (
          <span key={i} data-mention={p.id} className="rounded bg-brand-subtle px-0.5 font-semibold text-brand-fg">@{p.name}</span>
        ),
      )}
    </>
  )
}

/** Ô soạn bình luận có gợi ý @nhắc tên (gõ @ rồi tên, ↑ ↓ chọn, Enter / Tab chèn). Ctrl+Enter để gửi. */
export function BongMentionInput({
  value, onChange, people, placeholder, onSubmit, autoFocus, rows = 2, 'aria-label': ariaLabel,
}: {
  /** Giá trị dạng @[Tên](id) */
  value: string
  onChange: (v: string) => void
  people: CommentThreadProps['people']
  placeholder?: string
  onSubmit?: () => void
  autoFocus?: boolean
  rows?: number
  'aria-label'?: string
}) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const id = useId()
  const ta = useRef<HTMLTextAreaElement>(null)
  // Hiển thị "@Tên" trong ô; giữ bảng tên → id để chuyển lại khi xuất
  const known = useRef(new Map<string, string>())
  const toDisplay = (v: string) => v.replace(/@\[([^\]]+)\]\(([^)]+)\)/g, (_, n, i) => (known.current.set(n, i), '@' + n))
  const toValue = (d: string) => {
    const names = [...known.current.keys()].sort((a, b) => b.length - a.length)
    if (!names.length) return d
    const re = new RegExp('@(' + names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\p{N}])', 'gu')
    return d.replace(re, (_, n) => `@[${n}](${known.current.get(n)})`)
  }
  const [display, setDisplay] = useState(() => toDisplay(value))
  useEffect(() => {
    if (toValue(display) !== value) setDisplay(toDisplay(value))
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState<{ start: number; query: string } | null>(null)
  const [items, setItems] = useState<MentionPerson[]>([])
  const [active, setActive] = useState(0)
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!q) return
    if (Array.isArray(people)) {
      const f = fold(q.query)
      setItems(people.filter((p) => fold(p.name).split(/\s+/).some((w) => w.startsWith(f)) || fold(p.name).includes(f)).slice(0, 8))
      setActive(0)
      return
    }
    const ctrl = new AbortController()
    setLoading(true)
    const t = setTimeout(() => {
      people(q.query, ctrl.signal)
        .then((r) => (setItems(r.slice(0, 8)), setActive(0)))
        .catch(() => {})
        .finally(() => !ctrl.signal.aborted && setLoading(false))
    }, 200)
    return () => (ctrl.abort(), clearTimeout(t))
  }, [q?.query, q?.start, people]) // eslint-disable-line react-hooks/exhaustive-deps
  const update = (d: string, caret: number) => {
    setDisplay(d)
    onChange(toValue(d))
    setQ(mentionQuery(d, caret))
  }
  const pick = (p: MentionPerson) => {
    if (!q) return
    known.current.set(p.name, p.id)
    const caret = ta.current?.selectionStart ?? display.length
    const d = display.slice(0, q.start) + '@' + p.name + ' ' + display.slice(caret)
    const pos = q.start + p.name.length + 2
    setDisplay(d)
    onChange(toValue(d))
    setQ(null)
    requestAnimationFrame(() => ta.current?.setSelectionRange(pos, pos))
  }
  const open = !!q && (items.length > 0 || loading)
  const list: ListItem[] = items.map((p) => ({ key: p.id, label: p.name, description: p.description, icon: 'person' }))
  return (
    <>
      <textarea
        ref={ta}
        rows={rows}
        autoFocus={autoFocus}
        value={display}
        placeholder={placeholder ?? (en ? 'Write a comment… type @ to mention' : 'Viết bình luận… gõ @ để nhắc tên')}
        aria-label={ariaLabel ?? (en ? 'Comment' : 'Bình luận')}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open && list[active] ? `${id}-${active}` : undefined}
        onChange={(e) => update(e.target.value, e.target.selectionStart)}
        onClick={(e) => setQ(mentionQuery(display, e.currentTarget.selectionStart))}
        onBlur={() => setTimeout(() => setQ(null), 120)}
        onKeyDown={(e) => {
          if (open && list.length) {
            if (e.key === 'ArrowDown') return (e.preventDefault(), setActive((a) => (a + 1) % list.length))
            if (e.key === 'ArrowUp') return (e.preventDefault(), setActive((a) => (a - 1 + list.length) % list.length))
            if (e.key === 'Enter' || e.key === 'Tab') return (e.preventDefault(), pick(items[active]))
          }
          if (open && e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), setQ(null))
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) (e.preventDefault(), onSubmit?.())
        }}
        className="block min-h-16 w-full resize-y rounded-md border border-stroke bg-surface px-3 py-2 font-sans text-300 text-fg outline-none placeholder:text-fg-4 hover:border-stroke-hover focus:border-brand focus:shadow-[inset_0_-1px_0_var(--bong-brand)]"
      />
      <BongListboxPopup
        id={id}
        anchor={ta}
        open={open}
        items={list}
        active={active}
        onActive={setActive}
        onPick={(_, i) => pick(items[i])}
        query={q?.query}
        loading={loading}
        matchWidth={false}
      />
    </>
  )
}

/** Luồng bình luận: @nhắc tên, trả lời (1 cấp), sửa / xoá bình luận của mình, thời gian tương đối */
export function BongCommentThread({ comments, currentUser, people, onAdd, onEdit, onDelete, readOnly, now, emptyText, className }: CommentThreadProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (text: string, parent?: string) => {
    if (!text.trim() || busy) return false
    setBusy(true)
    try {
      await onAdd(text.trim(), mentionIds(text), parent)
      return true
    } finally {
      setBusy(false)
    }
  }
  const total = comments.reduce((s, c) => s + 1 + (c.replies?.length ?? 0), 0)

  const renderComment = (c: CommentItem, parent?: CommentItem) => {
    const mine = c.author.id === currentUser.id
    const isEditing = editing === c.id
    return (
      <li key={c.id} className="flex gap-3" aria-label={`${c.author.name}, ${relativeTime(c.createdAt, locale, now)}`}>
        <BongAvatar name={c.author.name} size={parent ? 24 : 32} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-300 font-semibold">{c.author.name}</span>
            <time dateTime={c.createdAt.toISOString()} title={c.createdAt.toLocaleString(locale)} className="text-200 text-fg-3">
              {relativeTime(c.createdAt, locale, now)}
            </time>
            {c.editedAt && <span className="text-200 text-fg-3">· {en ? 'edited' : 'đã sửa'}</span>}
          </div>
          {isEditing ? (
            <div className="flex flex-col gap-2">
              <BongMentionInput value={editText} onChange={setEditText} people={people} autoFocus aria-label={en ? 'Edit comment' : 'Sửa bình luận'} onSubmit={async () => (await onEdit?.(c.id, editText, mentionIds(editText)), setEditing(null))} />
              <div className="flex gap-2">
                <BongButton size="small" appearance="primary" disabled={!editText.trim()} onClick={async () => (await onEdit?.(c.id, editText, mentionIds(editText)), setEditing(null))}>{en ? 'Save' : 'Lưu'}</BongButton>
                <BongButton size="small" onClick={() => setEditing(null)}>{en ? 'Cancel' : 'Huỷ'}</BongButton>
              </div>
            </div>
          ) : (
            <p className="m-0 text-300 leading-5 break-words whitespace-pre-wrap"><MentionText text={c.text} /></p>
          )}
          {!readOnly && !isEditing && (
            <div className="-ms-2 flex gap-1">
              <BongButton size="small" appearance="transparent" onClick={() => (setReplyTo(parent?.id ?? c.id), setReplyText(parent && !mine ? `@[${c.author.name}](${c.author.id}) ` : ''))}>{en ? 'Reply' : 'Trả lời'}</BongButton>
              {mine && onEdit && <BongButton size="small" appearance="transparent" onClick={() => (setEditing(c.id), setEditText(c.text))}>{en ? 'Edit' : 'Sửa'}</BongButton>}
              {mine && onDelete && <BongButton size="small" appearance="transparent" onClick={() => onDelete(c.id)}>{en ? 'Delete' : 'Xoá'}</BongButton>}
            </div>
          )}
          {!parent && (c.replies?.length || replyTo === c.id) ? (
            <ul className="m-0 mt-1 flex list-none flex-col gap-3 border-s-2 border-stroke-2 ps-3">
              {c.replies?.map((r) => renderComment(r, c))}
              {replyTo === c.id && (
                <li className="flex gap-3">
                  <BongAvatar name={currentUser.name} size={24} />
                  <div className="flex flex-1 flex-col gap-2">
                    <BongMentionInput value={replyText} onChange={setReplyText} people={people} autoFocus aria-label={en ? `Reply to ${c.author.name}` : `Trả lời ${c.author.name}`} onSubmit={async () => (await send(replyText, c.id)) && (setReplyTo(null), setReplyText(''))} />
                    <div className="flex gap-2">
                      <BongButton size="small" appearance="primary" loading={busy} disabled={!replyText.trim()} onClick={async () => (await send(replyText, c.id)) && (setReplyTo(null), setReplyText(''))}>{en ? 'Reply' : 'Trả lời'}</BongButton>
                      <BongButton size="small" onClick={() => setReplyTo(null)}>{en ? 'Cancel' : 'Huỷ'}</BongButton>
                    </div>
                  </div>
                </li>
              )}
            </ul>
          ) : null}
        </div>
      </li>
    )
  }

  return (
    <section className={cn('flex flex-col gap-4 font-sans text-fg', className)} aria-label={en ? `Comments (${total})` : `Bình luận (${total})`}>
      {comments.length ? (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">{comments.map((c) => renderComment(c))}</ul>
      ) : (
        <p className="m-0 text-300 text-fg-3">{emptyText ?? (en ? 'No comments yet.' : 'Chưa có bình luận nào.')}</p>
      )}
      {!readOnly && (
        <div className="flex gap-3 border-t border-stroke-2 pt-4">
          <BongAvatar name={currentUser.name} size={32} />
          <div className="flex flex-1 flex-col gap-2">
            <BongMentionInput value={draft} onChange={setDraft} people={people} onSubmit={async () => (await send(draft)) && setDraft('')} />
            <div className="flex items-center gap-2">
              <BongButton size="small" appearance="primary" icon="send" loading={busy} disabled={!draft.trim()} onClick={async () => (await send(draft)) && setDraft('')}>{en ? 'Comment' : 'Gửi'}</BongButton>
              <span className="text-200 text-fg-3">Ctrl + Enter</span>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
