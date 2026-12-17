import { useState } from 'react'
import { BongAuditLog, BongCommentThread, diffObjects, plainText, readableVND, toast, type AuditEntry, type CommentItem } from '../../bong-ui'
import { DocExample } from '../DocExample'

const PEOPLE = [
  { id: 'u1', name: 'Nguyễn Văn An', description: 'Khối Tín dụng' },
  { id: 'u2', name: 'Trần Thị Bình', description: 'Phòng QLRR' },
  { id: 'u3', name: 'Lê Hoàng Cường', description: 'Khối Công nghệ' },
  { id: 'u4', name: 'Phạm Minh Đức', description: 'Kiểm toán nội bộ' },
  { id: 'u5', name: 'Vũ Thu Hà', description: 'Pháp chế' },
]
const NOW = new Date(2026, 11, 15, 15, 30)
const ago = (min: number) => new Date(NOW.getTime() - min * 60000)

export function CommentsDemo() {
  const me = PEOPLE[1]
  const [list, setList] = useState<CommentItem[]>([
    {
      id: 'c1', author: PEOPLE[0], createdAt: ago(60 * 26),
      text: 'Đề nghị nâng mức ảnh hưởng lên 4 vì có 3 khoản vay vượt hạn mức trên 2 tỷ. @[Trần Thị Bình](u2) xem giúp.',
      replies: [{ id: 'c2', author: PEOPLE[1], createdAt: ago(60 * 3), text: 'Đồng ý. Đã cập nhật đánh giá, nhờ @[Phạm Minh Đức](u4) xác nhận số liệu từ đợt kiểm toán Q3.' }],
    },
    { id: 'c3', author: PEOPLE[2], createdAt: ago(12), editedAt: ago(10), text: 'Phía CNTT đã bổ sung kiểm soát chặn phê duyệt vượt quyền trên hệ thống LOS.' },
  ])
  const [last, setLast] = useState('')
  let n = 10
  const add = (text: string, mentions: string[], parent?: string) => {
    const c: CommentItem = { id: `n${Date.now()}${n++}`, author: me, text, createdAt: new Date(NOW) }
    setList((l) => (parent ? l.map((x) => (x.id === parent ? { ...x, replies: [...(x.replies ?? []), c] } : x)) : [...l, c]))
    setLast(`onAdd("${plainText(text)}", [${mentions.map((m) => `'${m}'`).join(', ')}]${parent ? `, '${parent}'` : ''})`)
    if (mentions.length) toast.info('Đã gửi thông báo', mentions.map((m) => PEOPLE.find((p) => p.id === m)?.name).join(', '))
  }
  return (
    <DocExample id="comments-demo" title="Trao đổi trên hồ sơ rủi ro" desc="Gõ @ rồi “cuong” (không dấu cũng được) → ↑ ↓ → Enter. Ctrl + Enter để gửi. Bạn đang đăng nhập là Trần Thị Bình." code={'<BongCommentThread\n  comments={comments}\n  currentUser={me}\n  people={(q, signal) => api.searchUsers(q, signal)}\n  onAdd={(text, mentionIds, parentId) => api.comment(id, { text, mentionIds, parentId })}\n  onEdit={…} onDelete={…}\n/>'}>
      <div className="max-w-180">
        <BongCommentThread
          comments={list}
          currentUser={me}
          people={PEOPLE}
          now={NOW}
          onAdd={add}
          onEdit={(id, text) => setList((l) => l.map((c) => (c.id === id ? { ...c, text, editedAt: new Date(NOW) } : { ...c, replies: c.replies?.map((r) => (r.id === id ? { ...r, text, editedAt: new Date(NOW) } : r)) })))}
          onDelete={(id) => setList((l) => l.filter((c) => c.id !== id).map((c) => ({ ...c, replies: c.replies?.filter((r) => r.id !== id) })))}
        />
      </div>
      {last && <code className="block rounded bg-surface-2 p-2 text-200 break-all">{last}</code>}
    </DocExample>
  )
}

const LABELS = { status: 'Trạng thái', likelihood: 'Khả năng', impact: 'Ảnh hưởng', loss: 'Tổn thất ước tính', owner: 'Người phụ trách', due: 'Hạn xử lý', description: 'Mô tả', tags: 'Nhãn' }
const v1 = { status: 'Mới', likelihood: 3, impact: 3, loss: 1.2e9, owner: 'Nguyễn Văn An', due: new Date(2026, 11, 31), description: 'Một số khoản vay được phê duyệt vượt hạn mức của cấp phê duyệt tại chi nhánh.', tags: ['tín dụng'] }
const v2 = { ...v1, likelihood: 4, impact: 4, loss: 2.6e9, description: 'Ba khoản vay được phê duyệt vượt hạn mức của cấp phê duyệt tại chi nhánh Hà Nội trong quý 3, tổng dư nợ trên 2 tỷ.', tags: ['tín dụng', 'phân quyền'] }
const v3 = { ...v2, status: 'Đang xử lý', owner: 'Trần Thị Bình', due: new Date(2027, 0, 20) }
const ENTRIES: AuditEntry[] = [
  { id: 'e1', at: ago(60 * 50), actor: PEOPLE[0], action: 'create' },
  { id: 'e2', at: ago(60 * 26), actor: PEOPLE[0], action: 'update', changes: diffObjects(v1, v2, LABELS) },
  { id: 'e3', at: ago(60 * 3), actor: PEOPLE[1], action: 'status', changes: diffObjects(v2, v3, LABELS) },
  { id: 'e4', at: ago(40), actor: PEOPLE[3], action: 'reject', summary: 'đã từ chối xác nhận số liệu', note: 'Số dư nợ chưa khớp báo cáo kiểm toán Q3 (chênh 140 triệu).' },
  { id: 'e5', at: ago(8), actor: PEOPLE[1], action: 'update', changes: [{ field: 'loss', label: 'Tổn thất ước tính', from: 2.6e9, to: 2.74e9 }] },
]
export function AuditDemo() {
  return (
    <DocExample id="audit-demo" title="Lịch sử hồ sơ RR-1024" desc="Mô tả dài được so từng từ; trường tiền / ngày định dạng qua formatValue. Thử tìm “bình” hoặc “hạn”." code={'const changes = diffObjects(before, after, { loss: "Tổn thất ước tính", due: "Hạn xử lý" })\n<BongAuditLog\n  entries={[{ id, at, actor, action: "update", changes }]}\n  formatValue={(f, v) => f === "loss" ? readableVND(v) : undefined}\n/>'}>
      <div className="max-w-180">
        <BongAuditLog entries={ENTRIES} now={NOW} collapseAfter={3} formatValue={(f, v) => (f === 'loss' && typeof v === 'number' ? readableVND(v) : undefined)} />
      </div>
    </DocExample>
  )
}
