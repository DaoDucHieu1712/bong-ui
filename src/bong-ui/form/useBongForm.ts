import { useEffect, useMemo, useRef, useState } from 'react'
import { useBong } from '../provider/BongProvider'
import { asyncRules, getPath, setPath, validateSync, wildcard, type Rule } from './rules'

export type FormErrors = Record<string, string>
export interface SubmitResult { errors?: FormErrors; message?: string }

export interface UseBongFormOptions<T> {
  initialValues: T
  /** Quy tắc theo tên trường; trường trong mảng dùng "*": "contacts.*.email" */
  rules?: Record<string, Rule[]>
  /** Nhãn để ghép vào thông báo lỗi mặc định */
  labels?: Record<string, string>
  /** Kiểm tra chéo nhiều trường — trả về { tên: lỗi } */
  validate?: (values: T) => FormErrors | undefined
  /** Trường đang ẩn / không áp dụng → bỏ qua khi kiểm tra */
  isActive?: (name: string, values: T) => boolean
  /** Có thể trả về { errors, message } (lỗi từ server) */
  onSubmit?: (values: T) => void | SubmitResult | Promise<void | SubmitResult>
  /** Kiểm tra khi: rời ô (mặc định) · khi gõ · chỉ khi gửi. Sau lần gửi đầu, luôn kiểm tra khi gõ */
  mode?: 'blur' | 'change' | 'submit'
}

/**
 * Nhấn chuột vào nút submit → blur của ô đang nhập xảy ra trước click. Nếu blur hiện lỗi, nút bị đẩy xuống
 * và cú click trượt khỏi nút. Ghi lại thời điểm nhấn nút submit để bỏ qua kiểm tra lúc blur (submit sẽ kiểm tra tất cả).
 * Dùng pointerdown nên chạy cả trên Safari (nút không nhận focus khi bấm).
 */
let lastSubmitPress = 0
if (typeof document !== 'undefined')
  document.addEventListener('pointerdown', (e) => {
    if ((e.target as Element | null)?.closest?.('button[type=submit], input[type=submit]')) lastSubmitPress = Date.now()
  }, true)
const pressingSubmit = () => Date.now() - lastSubmitPress < 500

const deepEqual = (a: any, b: any): boolean => {
  if (a === b) return true
  if (a instanceof Date && b instanceof Date) return +a === +b
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => deepEqual(a[k], b[k]))
}
/** Mọi đường dẫn có quy tắc, mở rộng "*" theo số phần tử mảng hiện có */
function expand(pattern: string, values: any): string[] {
  const parts = pattern.split('.')
  let paths = ['']
  for (const p of parts) {
    if (p === '*') paths = paths.flatMap((base) => ((getPath(values, base.slice(1)) as any[]) ?? []).map((_, i) => `${base}.${i}`))
    else paths = paths.map((b) => `${b}.${p}`)
  }
  return paths.map((p) => p.slice(1))
}

/** Trạng thái form: giá trị, lỗi, touched, dirty, mảng trường, kiểm tra đồng bộ + bất đồng bộ, lỗi từ server */
export function useBongForm<T extends Record<string, any>>(opts: UseBongFormOptions<T>) {
  const { rules = {}, labels = {}, mode = 'blur' } = opts
  const { locale, t } = useBong()
  const [initial, setInitial] = useState(opts.initialValues)
  const [values, setValuesState] = useState<T>(opts.initialValues)
  const [errors, setErrorsState] = useState<FormErrors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [validating, setValidating] = useState<Record<string, boolean>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitCount, setSubmitCount] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const valuesRef = useRef(values)
  valuesRef.current = values
  const asyncCtl = useRef<Record<string, { ctrl: AbortController; timer: ReturnType<typeof setTimeout>; done: Promise<string | undefined> }>>({})
  useEffect(() => () => Object.values(asyncCtl.current).forEach((a) => (a.ctrl.abort(), clearTimeout(a.timer))), [])

  const rulesOf = (name: string) => rules[name] ?? rules[wildcard(name)]
  const labelOf = (name: string) => labels[name] ?? labels[wildcard(name)] ?? t('fieldFallback')
  const active = (name: string, v: T) => opts.isActive?.(name, v) ?? true
  const allNames = (v: T) => [...new Set(Object.keys(rules).flatMap((p) => (p.includes('*') ? expand(p, v) : [p])))].filter((n) => active(n, v))

  const setError = (name: string, msg?: string) =>
    setErrorsState((e) => {
      if ((e[name] ?? undefined) === (msg || undefined)) return e
      const n = { ...e }
      if (msg) n[name] = msg
      else delete n[name]
      return n
    })

  /** Kiểm tra 1 trường: đồng bộ ngay; bất đồng bộ có debounce + huỷ lần trước */
  const validateField = (name: string, v: T = valuesRef.current): Promise<string | undefined> => {
    if (!active(name, v)) {
      setError(name)
      return Promise.resolve(undefined)
    }
    const value = getPath(v, name)
    const cross = opts.validate?.(v)?.[name]
    const sync = validateSync(value, rulesOf(name), v, labelOf(name), locale) ?? cross
    const prev = asyncCtl.current[name]
    if (prev) (prev.ctrl.abort(), clearTimeout(prev.timer))
    const ar = asyncRules(rulesOf(name))
    if (sync || !ar.length) {
      setError(name, sync)
      setValidating((s) => (s[name] ? { ...s, [name]: false } : s))
      return Promise.resolve(sync)
    }
    const ctrl = new AbortController()
    setValidating((s) => ({ ...s, [name]: true }))
    let timer!: ReturnType<typeof setTimeout>
    const done = new Promise<string | undefined>((resolve) => {
      timer = setTimeout(async () => {
        let msg: string | undefined
        for (const r of ar) {
          try {
            msg = (await r.validate(value, v, ctrl.signal)) || undefined
          } catch {
            msg = undefined
          }
          if (ctrl.signal.aborted) return resolve(undefined)
          if (msg) break
        }
        setError(name, msg)
        setValidating((s) => ({ ...s, [name]: false }))
        resolve(msg)
      }, Math.max(...ar.map((r) => r.debounce ?? 400)))
    })
    asyncCtl.current[name] = { ctrl, timer, done }
    return done
  }

  /** Kiểm tra toàn bộ (gồm bất đồng bộ) → { tên: lỗi } */
  const validateAll = async (v: T = valuesRef.current): Promise<FormErrors> => {
    const names = allNames(v)
    const cross = opts.validate?.(v) ?? {}
    const out: FormErrors = {}
    await Promise.all(
      names.map(async (n) => {
        const msg = validateSync(getPath(v, n), rulesOf(n), v, labelOf(n), locale) ?? cross[n] ?? (asyncRules(rulesOf(n)).length ? await validateField(n, v) : undefined)
        if (msg) out[n] = msg
      }),
    )
    for (const [k, m] of Object.entries(cross)) if (m && !out[k] && active(k, v)) out[k] = m
    setErrorsState(out)
    return out
  }

  /** Kiểm tra một phần form (vd. 1 bước wizard): chỉ các trường thoả `pick` */
  const validateSome = async (pick: (name: string) => boolean, v: T = valuesRef.current): Promise<FormErrors> => {
    const names = allNames(v).filter(pick)
    const out: FormErrors = {}
    await Promise.all(names.map(async (n) => { const m = await validateField(n, v); if (m) out[n] = m }))
    const cross = opts.validate?.(v) ?? {}
    for (const [k, m] of Object.entries(cross)) if (m && pick(k) && !out[k] && active(k, v)) (out[k] = m, setError(k, m))
    setTouched((t) => ({ ...t, ...Object.fromEntries(names.map((k) => [k, true])) }))
    return out
  }

  const liveValidate = mode === 'change' || submitCount > 0
  const setValue = (name: string, value: any) => {
    const next = setPath(valuesRef.current, name, value)
    valuesRef.current = next
    setValuesState(next)
    setFormError(null)
    if (liveValidate || (mode === 'blur' && (touched[name] || errors[name]))) {
      validateField(name, next)
      // trường phụ thuộc (vd. xác nhận mật khẩu) đang có lỗi → kiểm tra lại
      Object.keys(errors).filter((k) => k !== name).forEach((k) => validateField(k, next))
    }
  }
  const setValues = (patch: Partial<T>) => {
    const next = { ...valuesRef.current, ...patch }
    valuesRef.current = next
    setValuesState(next)
  }
  const blur = (name: string) => {
    setTouched((t) => (t[name] ? t : { ...t, [name]: true }))
    if (pressingSubmit()) return
    if (mode !== 'submit' || submitCount > 0) validateField(name)
  }

  const submit = async (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.()
    setSubmitCount((c) => c + 1)
    setFormError(null)
    const errs = await validateAll()
    setTouched((t) => ({ ...t, ...Object.fromEntries(Object.keys(errs).map((k) => [k, true])) }))
    if (Object.keys(errs).length) return { ok: false as const, errors: errs }
    setSubmitting(true)
    try {
      const res = await opts.onSubmit?.(valuesRef.current)
      if (res && (res.errors || res.message)) {
        if (res.errors) setErrorsState((x) => ({ ...x, ...res.errors }))
        setFormError(res.message ?? null)
        return { ok: false as const, errors: res.errors ?? {} }
      }
      setInitial(valuesRef.current) // đã lưu → hết “chưa lưu”
      return { ok: true as const, errors: {} }
    } catch (err: any) {
      setFormError(err?.message ?? t('submitFailed'))
      return { ok: false as const, errors: {} }
    } finally {
      setSubmitting(false)
    }
  }
  const reset = (next: T = initial) => {
    Object.values(asyncCtl.current).forEach((a) => (a.ctrl.abort(), clearTimeout(a.timer)))
    valuesRef.current = next
    setInitial(next)
    setValuesState(next)
    setErrorsState({})
    setTouched({})
    setValidating({})
    setSubmitCount(0)
    setFormError(null)
  }

  /** Thao tác mảng trường: thêm / xoá / đổi chỗ — dời lỗi theo */
  const array = (name: string) => {
    const items: any[] = getPath(values, name) ?? []
    const shiftErrors = (map: (i: number) => number | null) =>
      setErrorsState((e) => {
        const out: FormErrors = {}
        for (const [k, m] of Object.entries(e)) {
          const hit = k.match(new RegExp(`^${name.replace(/\./g, '\\.')}\\.(\\d+)(\\..*)?$`))
          if (!hit) out[k] = m
          else {
            const j = map(+hit[1])
            if (j !== null) out[`${name}.${j}${hit[2] ?? ''}`] = m
          }
        }
        return out
      })
    return {
      items,
      append: (item: any) => setValue(name, [...items, item]),
      remove: (i: number) => {
        setValue(name, items.filter((_, k) => k !== i))
        shiftErrors((k) => (k === i ? null : k > i ? k - 1 : k))
      },
      move: (from: number, to: number) => {
        if (to < 0 || to >= items.length) return
        const next = [...items]
        next.splice(to, 0, next.splice(from, 1)[0])
        setValue(name, next)
        shiftErrors((k) => (k === from ? to : from < to && k > from && k <= to ? k - 1 : from > to && k >= to && k < from ? k + 1 : k))
      },
    }
  }

  const dirty = useMemo(() => !deepEqual(values, initial), [values, initial])
  /** Props gắn vào control: value / onChange / onBlur */
  const bind = (name: string) => ({
    value: getPath(values, name),
    onChange: (v: any) => setValue(name, v),
    onBlur: () => blur(name),
  })
  return {
    values, errors, touched, validating, dirty, submitting, submitCount, formError,
    isValid: Object.keys(errors).length === 0,
    setValue, setValues, setError, setErrors: (e: FormErrors) => setErrorsState((x) => ({ ...x, ...e })), setFormError,
    blur, validateField, validateAll, validateSome, submit, reset, array, bind,
    get: (name: string) => getPath(values, name),
    rulesOf, labelOf,
  }
}
export type BongFormApi<T extends Record<string, any> = any> = ReturnType<typeof useBongForm<T>>
