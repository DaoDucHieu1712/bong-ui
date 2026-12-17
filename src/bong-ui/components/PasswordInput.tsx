import { useT } from '../provider/BongProvider'
import { useState } from 'react'
import { passwordRules, passwordStrength } from '../core/inputFormat'
import { cx, useField } from '../hooks'
import { BongIcon } from './Icon'
import { BongInput, type InputProps } from './Input'

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'revealable'> {
  /** Thanh độ mạnh */
  showStrength?: boolean
  /** Danh sách tiêu chí ✓ / ✗ */
  showRules?: boolean
  minLength?: number
}

const LEVEL = [
  { text: '', cls: '' },
  { text: 'pwWeak', cls: 'bg-danger text-danger' },
  { text: 'pwFair', cls: 'bg-warning text-warning' },
  { text: 'pwGood', cls: 'bg-brand text-brand-fg' },
  { text: 'pwStrong', cls: 'bg-success text-success' },
] as const

/** Mật khẩu: hiện / ẩn, độ mạnh, tiêu chí, cảnh báo Caps Lock */
export function BongPasswordInput({ value, showStrength = true, showRules, minLength = 8, onKeyDown, onKeyUp, onBlur, ...rest }: PasswordInputProps) {
  const tr = useT()
  const field = useField()
  const [caps, setCaps] = useState(false)
  const p = String(value ?? '')
  const score = passwordStrength(p, minLength)
  const checkCaps = (e: React.KeyboardEvent) => setCaps(e.getModifierState?.('CapsLock') ?? false)
  return (
    <div className="flex w-full flex-col gap-1.5">
      <BongInput
        type="password"
        autoComplete="new-password"
        value={value}
        onKeyDown={(e) => (checkCaps(e), onKeyDown?.(e))}
        onKeyUp={(e) => (checkCaps(e), onKeyUp?.(e))}
        onBlur={(e) => (setCaps(false), onBlur?.(e))}
        {...rest}
      />
      {caps && (
        <div role="status" className="flex items-center gap-1 text-200 text-warning">
          <BongIcon name="warning" size={12} strokeWidth={2} /> {tr('capsLock')}
        </div>
      )}
      {showStrength && p && (
        <div className="flex items-center gap-2" aria-live="polite">
          <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
            {[1, 2, 3, 4].map((i) => <span key={i} className={cx('h-1 rounded-full', i <= score ? LEVEL[score].cls.split(' ')[0] : 'bg-stroke-2')} />)}
          </div>
          <span className={cx('min-w-18 text-end text-200 font-semibold', LEVEL[score].cls.split(' ')[1])}>
            <span className="sr-only">{tr('pwStrength')}</span>
            {score ? tr(LEVEL[score].text as 'pwWeak') : ''}
          </span>
        </div>
      )}
      {showRules && (
        <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-0.5 p-0 text-200" aria-describedby={field?.id}>
          {passwordRules(minLength, { length: tr('pwRuleLength', minLength), case: tr('pwRuleCase'), digit: tr('pwRuleDigit'), symbol: tr('pwRuleSymbol') }).map((r) => {
            const pass = r.test(p)
            return (
              <li key={r.key} className={cx('flex items-center gap-1', pass ? 'text-success' : 'text-fg-3')}>
                <BongIcon name={pass ? 'checkmark' : 'dismiss'} size={12} strokeWidth={2} />
                {r.label}
                <span className="sr-only">{pass ? tr('pwPass') : tr('pwFail')}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
