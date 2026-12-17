import { useT } from '../provider/BongProvider'
import { useEffect, useState } from 'react'
import { cx } from '../hooks'
import { BongIcon } from './Icon'

/** Bảng màu avatar Fluent (nền tint + chữ đậm) */
const PALETTE = [
  ['#fdf6f3', '#b33316'], ['#fef7b2', '#6e6213'], ['#e0f2f2', '#00666d'], ['#d6f2e0', '#0b6a0b'],
  ['#e8ebfa', '#3a49a8'], ['#f7e3f3', '#8f1a73'], ['#fbe4e8', '#a4262c'], ['#e9f4fb', '#005a9e'],
  ['#f0e9f7', '#5c2e91'], ['#fdeee6', '#9d4316'], ['#eef7e6', '#486b14'], ['#e6f3f9', '#004e8c'],
  ['#fcf0ed', '#8e562e'], ['#f4f1ec', '#5d5a58'], ['#ece9f7', '#4f3b98'], ['#e5f4ef', '#036c5f'],
]
const PRESENCE = {
  available: { cls: 'bg-[#13a10e]' },
  busy: { cls: 'bg-[#c50f1f]' },
  away: { cls: 'bg-[#ffaa44]' },
  dnd: { cls: "bg-[#c50f1f] after:content-[''] after:absolute after:inset-x-[20%] after:top-[42%] after:h-[16%] after:bg-white after:rounded-[1px]" },
  offline: { cls: 'bg-surface shadow-[inset_0_0_0_1px_var(--bong-fg-3)]' },
  'out-of-office': { cls: 'bg-[#b4009e]' },
} as const

export interface AvatarProps {
  name?: string
  src?: string
  size?: 16 | 20 | 24 | 28 | 32 | 36 | 40 | 48 | 56 | 64 | 72 | 96 | 120 | 128
  shape?: 'circular' | 'square'
  /** colorful: màu tự sinh theo tên (như Outlook) */
  color?: 'colorful' | 'neutral' | 'brand'
  presence?: keyof typeof PRESENCE
  active?: boolean
  className?: string
}

/** Tên Việt: chữ đầu của từ đầu + từ cuối (Đào Đức Hiếu → ĐH) */
export function initialsOf(name = '') {
  const w = name.trim().split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x))
  if (!w.length) return ''
  return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toLocaleUpperCase('vi')
}

export function BongAvatar({ name, src, size = 32, shape = 'circular', color = 'colorful', presence, active, className }: AvatarProps) {
  const tr = useT()
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  let bg = 'var(--bong-bg-4)'
  let fg = 'var(--bong-fg-2)'
  if (color === 'brand') [bg, fg] = ['var(--bong-brand)', '#fff']
  else if (color === 'colorful' && name) {
    let h = 0
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
    ;[bg, fg] = PALETTE[h % PALETTE.length]
  }
  const fs = size <= 20 ? 9 : size <= 28 ? 10 : size <= 36 ? 12 : size <= 48 ? 16 : size <= 64 ? 20 : size <= 96 ? 28 : 40
  const ps = size <= 32 ? 10 : size <= 56 ? 14 : 20
  const ini = initialsOf(name)
  const round = shape === 'circular' ? 'rounded-full' : 'rounded'
  return (
    <span
      role="img"
      aria-label={[name, presence && tr(`presence_${presence}` as any)].filter(Boolean).join(', ') || 'Avatar'}
      className={cx('relative inline-grid shrink-0 place-items-center align-middle font-sans font-semibold select-none', round, active && 'shadow-[0_0_0_2px_var(--bong-bg),0_0_0_4px_var(--bong-brand)]', className)}
      style={{ width: size, height: size, fontSize: fs, background: bg, color: fg }}
    >
      {src && !failed ? (
        <img src={src} alt={name} className={cx('size-full object-cover', round)} onError={() => setFailed(true)} />
      ) : ini ? (
        <span>{ini}</span>
      ) : (
        <BongIcon name="person" size={Math.round(size * 0.6)} />
      )}
      {presence && (
        <span
          title={tr(`presence_${presence}` as any)}
          className={cx('absolute -end-px -bottom-px box-border rounded-full border-2 border-surface', PRESENCE[presence].cls)}
          style={{ width: ps, height: ps }}
        />
      )}
    </span>
  )
}
