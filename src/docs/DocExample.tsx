import { useState, type ReactNode } from 'react'
import { BongButton, cx, toast } from '../bong-ui'

export interface DocExampleProps {
  id?: string
  title: string
  desc?: ReactNode
  code?: string
  padded?: boolean
  bg?: 'default' | 'canvas'
  children?: ReactNode
}

/** Khung một ví dụ: tiêu đề, mô tả, vùng xem trước, nút xem / sao chép mã */
export function DocExample({ id, title, desc, code, padded = true, bg = 'default', children }: DocExampleProps) {
  const [show, setShow] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code ?? '')
      toast.success('Đã sao chép mã')
    } catch {
      toast.error('Không sao chép được', 'Trình duyệt chặn clipboard.')
    }
  }
  return (
    <section id={id} className="flex scroll-mt-4 flex-col gap-2">
      <header>
        <h3 className="m-0 text-400 font-semibold">{title}</h3>
        {desc && <p className="mt-0.5 mb-0 text-300 text-fg-3">{desc}</p>}
      </header>
      <div className="overflow-hidden rounded-lg border border-stroke-2 bg-surface">
        <div className={cx('flex flex-col gap-3', padded && 'p-6', bg === 'canvas' && 'bg-canvas')}>{children}</div>
        {code && (
          <div className="flex gap-1 border-t border-stroke-2 bg-surface-2 px-2 py-1">
            <BongButton appearance="subtle" size="small" icon="document" onClick={() => setShow((s) => !s)}>{show ? 'Ẩn mã' : 'Xem mã'}</BongButton>
            {show && <BongButton appearance="subtle" size="small" icon="copy" onClick={copy}>Sao chép</BongButton>}
          </div>
        )}
        {code && show && (
          <pre tabIndex={0} className="bong-scroll m-0 max-h-90 overflow-auto focus-visible:outline-none focus-visible:ring-fluent border-t border-stroke-2 bg-[#1f1f1f] px-4 py-3 font-mono text-[12.5px] leading-[1.6] text-[#e6e6e6]">
            <code>{code.trim()}</code>
          </pre>
        )}
      </div>
    </section>
  )
}
