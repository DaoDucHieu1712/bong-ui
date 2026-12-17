import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BongButton } from '../components/Button'
import { BongCheckbox } from '../components/Checkbox'
import { BongCheckboxGroup } from '../components/CheckboxGroup'
import { BongColorPicker } from '../components/ColorPicker'
import { BongCombobox } from '../components/Combobox'
import { BongDatePicker, BongDateRangePicker } from '../components/DateRangePicker'
import { BongField } from '../components/Field'
import { BongFileUpload } from '../components/FileUpload'
import { BongInput } from '../components/Input'
import { BongMaskedInput } from '../components/MaskedInput'
import { BongMessageBar } from '../components/MessageBar'
import { BongNumberInput } from '../components/NumberInput'
import { BongOtpInput } from '../components/OtpInput'
import { BongPasswordInput } from '../components/PasswordInput'
import { BongRadioGroup } from '../components/RadioGroup'
import { BongRating } from '../components/Rating'
import { BongSegmented } from '../components/Segmented'
import type { SelectOption } from '../components/Select'
import { BongSelect } from '../components/Select'
import { BongSlider } from '../components/Slider'
import { BongSpinButton } from '../components/SpinButton'
import { BongStepper } from '../components/Stepper'
import { BongSwitch } from '../components/Switch'
import { BongTagInput } from '../components/TagInput'
import { BongTextarea } from '../components/Textarea'
import { BongTimePicker } from '../components/TimePicker'
import { BongTreeSelect } from '../components/TreeSelect'
import { cn } from '../components/tv'
import { BongGrid, BongGridItem } from '../layout/Grid'
import type { Responsive } from '../layout/tokens'
import { useBong, useT } from '../provider/BongProvider'
import { getPath, isRequired, type Rule } from './rules'
import { useBongForm, type BongFormApi, type SubmitResult } from './useBongForm'

export type FormFieldType =
  | 'text' | 'email' | 'tel' | 'url' | 'password' | 'textarea' | 'search'
  | 'number' | 'currency' | 'percent' | 'spin'
  | 'select' | 'combobox' | 'tags' | 'treeselect'
  | 'date' | 'daterange' | 'time'
  | 'checkbox' | 'switch' | 'radio' | 'checkbox-group' | 'segmented'
  | 'slider' | 'rating' | 'color' | 'masked' | 'otp' | 'file'
  | 'array' | 'section' | 'custom'

export interface FieldRenderProps {
  name: string
  value: any
  onChange: (v: any) => void
  onBlur: () => void
  invalid: boolean
  disabled: boolean
  form: BongFormApi
}

export interface FormFieldSchema {
  name: string
  type: FormFieldType
  label?: string
  /** Tiêu đề / mô tả nhóm (type = 'section') */
  description?: ReactNode
  required?: boolean
  rules?: Rule[]
  placeholder?: string
  hint?: ReactNode
  options?: SelectOption[] | any[]
  /** Props bổ sung cho control (vd { mask: 'phoneVN' }, { multiple: true }) */
  props?: Record<string, any>
  /** Số cột chiếm trong lưới form */
  span?: Responsive<number | 'full'>
  /** Chỉ hiện (và chỉ kiểm tra) khi điều kiện đúng */
  visibleWhen?: (values: any) => boolean
  disabledWhen?: (values: any) => boolean
  /** type = 'array': các trường của 1 phần tử */
  fields?: FormFieldSchema[]
  itemLabel?: (index: number, item: any) => ReactNode
  addLabel?: string
  newItem?: () => any
  minItems?: number
  maxItems?: number
  /** type = 'custom' */
  render?: (p: FieldRenderProps) => ReactNode
}

export interface BongFormProps<T extends Record<string, any>> {
  schema: FormFieldSchema[]
  initialValues: T
  onSubmit?: (values: T) => void | SubmitResult | Promise<void | SubmitResult>
  /** Kiểm tra chéo nhiều trường */
  validate?: (values: T) => Record<string, string> | undefined
  onChange?: (values: T) => void
  mode?: 'blur' | 'change' | 'submit'
  columns?: Responsive<number>
  labelPosition?: 'top' | 'left'
  size?: 'small' | 'medium' | 'large'
  submitLabel?: string
  resetLabel?: string | false
  /** Nút thêm cạnh Lưu / Huỷ */
  actions?: ReactNode
  /** Thanh nút dính đáy vùng cuộn */
  stickyFooter?: boolean
  /** Cảnh báo khi đóng tab / tải lại mà chưa lưu */
  warnOnLeave?: boolean
  /** Khối tổng hợp lỗi sau khi gửi (bấm để nhảy tới ô lỗi) */
  errorSummary?: boolean
  readOnly?: boolean
  /** Lấy API form ra ngoài (submit / reset / setValue…) */
  formRef?: (api: BongFormApi<T>) => void
  /**
   * Chia form thành nhiều bước (wizard). `fields` = tên các trường cấp 1 (cả section) thuộc bước đó.
   * "Tiếp tục" chỉ kiểm tra trường của bước hiện tại; Gửi ở bước cuối kiểm tra tất cả và nhảy về bước có lỗi.
   */
  steps?: { title: ReactNode; description?: ReactNode; fields: string[]; optional?: boolean }[]
  stepperOrientation?: 'horizontal' | 'vertical'
  onStepChange?: (index: number) => void
  /**
   * Tự lưu nháp vào localStorage theo khoá này (debounce 800ms khi có thay đổi chưa lưu).
   * Mở lại form → khôi phục + thông báo có nút "Bỏ nháp". Gửi thành công / Huỷ thay đổi → xoá nháp.
   * Không lưu trường mật khẩu / OTP / file.
   */
  draftKey?: string
  className?: string
  id?: string
}

const DRAFT_PREFIX = 'bong-draft:'
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/
/** Đọc nháp; chuỗi ISO → Date (JSON không giữ kiểu Date) */
export function readDraft<T>(key: string): { at: number; values: T } | null {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + key)
    if (!raw) return null
    return JSON.parse(raw, (_, v) => (typeof v === 'string' && ISO.test(v) ? new Date(v) : v))
  } catch {
    return null
  }
}

const flatten = (schema: FormFieldSchema[], prefix = ''): { name: string; f: FormFieldSchema }[] =>
  schema.flatMap((f) => (f.type === 'section' ? [] : f.type === 'array' ? [{ name: prefix + f.name, f }, ...flatten(f.fields ?? [], `${prefix}${f.name}.*.`)] : [{ name: prefix + f.name, f }]))

/** Focus vào control của trường (cuộn tới nếu cần) */
export function focusField(name: string, root: ParentNode = document) {
  const box = root.querySelector<HTMLElement>(`[data-field="${CSS.escape(name)}"]`)
  const el = box?.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]), textarea, [role=combobox], [role=slider], button:not([disabled]), [tabindex="0"]')
  box?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el?.focus({ preventScroll: true })
}

/** Form dựng từ schema: bố cục lưới, kiểm tra hợp lệ, trường điều kiện, mảng trường, tóm tắt lỗi, cảnh báo rời trang */
export function BongForm<T extends Record<string, any>>({
  schema, initialValues, onSubmit, validate, onChange, mode = 'blur', columns = { base: 1, md: 2 }, labelPosition = 'top', size, submitLabel, resetLabel,
  actions, stickyFooter, warnOnLeave = true, errorSummary = true, readOnly, formRef, steps, stepperOrientation = 'horizontal', onStepChange, draftKey, className, id,
}: BongFormProps<T>) {
  const tr = useT()
  const { locale } = useBong()
  const root = useRef<HTMLFormElement>(null)
  const flat = useMemo(() => flatten(schema), [schema])
  const byPattern = useMemo(() => Object.fromEntries(flat.map((x) => [x.name, x.f])), [flat])
  const rules = useMemo(() => {
    const out: Record<string, Rule[]> = {}
    for (const { name, f } of flat) {
      const r = [...(f.required && !isRequired(f.rules) ? [{ type: 'required' as const }] : []), ...(f.rules ?? [])]
      if (f.type === 'array') {
        if (f.minItems) r.push({ type: 'minItems', value: f.minItems })
        if (f.maxItems) r.push({ type: 'maxItems', value: f.maxItems })
      }
      if (r.length) out[name] = r
    }
    return out
  }, [flat])
  const labels = useMemo(() => Object.fromEntries(flat.map(({ name, f }) => [name, f.label ?? name])), [flat])
  /** Trường ẩn (visibleWhen) → không kiểm tra; với phần tử mảng, đánh giá theo cả phần tử */
  const isActive = (name: string, values: T) => {
    const parts = name.split('.')
    for (let i = 1; i <= parts.length; i++) {
      const path = parts.slice(0, i).join('.')
      const pattern = path.replace(/\.\d+(?=\.|$)/g, '.*')
      const f = byPattern[pattern]
      if (f?.visibleWhen) {
        const scope = /\.\d+\./.test(name) && i > 2 ? getPath(values, parts.slice(0, i - 1).join('.')) : values
        if (!f.visibleWhen(scope)) return false
      }
    }
    return true
  }
  const form = useBongForm<T>({ initialValues, rules, labels, validate, isActive, onSubmit, mode })
  formRef?.(form)

  // ───────── Nháp tự lưu
  const secretNames = useMemo(() => flat.filter(({ f }) => ['password', 'otp', 'file'].includes(f.type)).map((x) => x.name), [flat])
  const [draftInfo, setDraftInfo] = useState<{ restoredAt?: number; savedAt?: number } | null>(null)
  const draftLoaded = useRef(false)
  useEffect(() => {
    if (!draftKey || draftLoaded.current) return
    draftLoaded.current = true
    const d = readDraft<T>(draftKey)
    if (d) {
      form.setValues(d.values)
      setDraftInfo({ restoredAt: d.at })
    }
  }, [draftKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!draftKey || !draftLoaded.current) return
    if (!form.dirty) return
    const h = setTimeout(() => {
      const at = Date.now()
      const v: any = JSON.parse(JSON.stringify(form.values))
      for (const n of secretNames) if (!n.includes('*')) delete v[n]
      try {
        localStorage.setItem(DRAFT_PREFIX + draftKey, JSON.stringify({ at, values: v }))
        setDraftInfo((x) => ({ ...x, savedAt: at }))
      } catch {
        /* hết dung lượng / bị chặn */
      }
    }, 800)
    return () => clearTimeout(h)
  }, [form.values, form.dirty, draftKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const clearDraft = () => {
    if (!draftKey) return
    try {
      localStorage.removeItem(DRAFT_PREFIX + draftKey)
    } catch {
      /* bỏ qua */
    }
    setDraftInfo(null)
  }
  const time = (t: number) => new Date(t).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })

  // ───────── Bước (wizard)
  const [step, setStepState] = useState(0)
  const [stepErrors, setStepErrors] = useState<Set<number>>(new Set())
  const lastStep = steps ? steps.length - 1 : 0
  const stepOfName = (name: string) => (steps ? steps.findIndex((s) => s.fields.includes(name.split('.')[0])) : -1)
  const setStep = (i: number) => {
    setStepState(i)
    onStepChange?.(i)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[data-step-heading]')?.focus())
  }
  const next = async () => {
    if (!steps) return
    const errs = await form.validateSome((n) => stepOfName(n) === step)
    const bad = Object.keys(errs)
    setStepErrors((s) => { const n = new Set(s); bad.length ? n.add(step) : n.delete(step); return n })
    if (bad.length) return requestAnimationFrame(() => root.current && focusField(bad[0], root.current))
    setStep(Math.min(lastStep, step + 1))
  }
  useEffect(() => onChange?.(form.values), [form.values])
  useEffect(() => {
    if (!warnOnLeave || !form.dirty) return
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [warnOnLeave, form.dirty])

  const errorList = Object.entries(form.errors)
  /** "actions.1.action" → "Hành động 2: " — để biết lỗi thuộc phần tử nào */
  const arrayPrefix = (k: string) => {
    const m = k.match(/^(.*?)\.(\d+)\./)
    if (!m) return null
    const f = byPattern[m[1].replace(/\.\d+(?=\.|$)/g, '.*')]
    return f ? <span className="font-semibold">{f.label} {+m[2] + 1}: </span> : null
  }
  const showSummary = errorSummary && form.submitCount > 0 && (errorList.length > 0 || !!form.formError)
  const summaryRef = useRef<HTMLDivElement>(null)
  const submit = async (e: React.FormEvent) => {
    if (steps && step < lastStep) {
      e.preventDefault()
      return next()
    }
    const res = await form.submit(e)
    if (res.ok) clearDraft()
    if (!res.ok && steps) {
      const bad = new Set(Object.keys(res.errors).map(stepOfName).filter((i) => i >= 0))
      setStepErrors(bad)
      const firstBad = Math.min(...bad)
      if (Number.isFinite(firstBad) && firstBad !== step) {
        setStepState(firstBad)
        onStepChange?.(firstBad)
        const k = Object.keys(res.errors).find((n) => stepOfName(n) === firstBad)
        return setTimeout(() => root.current && k && focusField(k, root.current), 50)
      }
    }
    if (!res.ok) {
      const first = flat.map((x) => x.name).flatMap((p) => Object.keys(res.errors).filter((k) => k.replace(/\.\d+(?=\.|$)/g, '.*') === p))[0]
      // form có thể đã bị gỡ (dialog đóng) trước khung hình kế tiếp
      requestAnimationFrame(() => root.current && (first ? focusField(first, root.current) : summaryRef.current?.focus()))
    }
  }

  const renderControl = (f: FormFieldSchema, name: string, scope: any): ReactNode => {
    const value = getPath(form.values, name)
    const invalid = !!form.errors[name]
    const disabled = readOnly || !!f.disabledWhen?.(scope)
    const set = (v: any) => form.setValue(name, v)
    const blur = () => form.blur(name)
    const common = { disabled, ...f.props }
    const opts = (f.options ?? []) as SelectOption[]
    switch (f.type) {
      case 'text': case 'email': case 'tel': case 'url': case 'search':
        return <BongInput type={f.type} value={value ?? ''} onChange={set} onBlur={blur} placeholder={f.placeholder} readOnly={readOnly} {...common} />
      case 'password': return <BongPasswordInput value={value ?? ''} onChange={set} onBlur={blur} placeholder={f.placeholder} {...common} />
      case 'textarea': return <BongTextarea value={value ?? ''} onChange={set} onBlur={blur} placeholder={f.placeholder} readOnly={readOnly} {...common} />
      case 'number': case 'currency': case 'percent':
        return <span onBlur={blur} className="contents"><BongNumberInput format={f.type} value={value ?? null} onChange={set} placeholder={f.placeholder} readOnly={readOnly} {...common} /></span>
      case 'spin': return <span onBlur={blur} className="contents"><BongSpinButton value={value ?? null} onChange={set} placeholder={f.placeholder} {...common} /></span>
      case 'select': return <span onBlur={blur} className="contents"><BongSelect value={value ?? null} onChange={(v: any) => (set(v), form.blur(name))} options={opts} placeholder={f.placeholder} {...common} /></span>
      case 'combobox': return <span onBlur={blur} className="contents"><BongCombobox value={value ?? ''} onChange={set} options={f.options as any} placeholder={f.placeholder} {...common} /></span>
      case 'tags': return <span onBlur={blur} className="contents"><BongTagInput value={value ?? []} onChange={set} placeholder={f.placeholder} {...common} /></span>
      case 'treeselect': return <span onBlur={blur} className="contents"><BongTreeSelect value={value ?? null} onChange={(v: any) => (set(v), form.blur(name))} nodes={opts as any} placeholder={f.placeholder} {...common} /></span>
      case 'date': return <BongDatePicker value={value ?? null} onChange={(v) => (set(v), form.blur(name))} className="w-full [&>button]:w-full" {...common} />
      case 'daterange': return <BongDateRangePicker value={value} onChange={(v) => (set(v), form.blur(name))} className="w-full [&>button]:w-full" {...common} />
      case 'time': return <span onBlur={blur} className="contents"><BongTimePicker value={value ?? null} onChange={set} {...common} /></span>
      case 'checkbox': return <BongCheckbox checked={!!value} onChange={(v: boolean) => (set(v), form.blur(name))} label={f.label} {...common} />
      case 'switch': return <BongSwitch checked={!!value} onChange={(v) => (set(v), form.blur(name))} label={f.placeholder} {...common} />
      case 'radio': return <BongRadioGroup value={value ?? null} onChange={(v) => (set(v), form.blur(name))} options={opts as any} layout="horizontal" {...common} />
      case 'checkbox-group': return <BongCheckboxGroup value={value ?? []} onChange={(v) => (set(v), form.blur(name))} options={opts as any} layout="horizontal" {...common} />
      case 'segmented': return <BongSegmented value={value ?? null} onChange={(v) => (set(v), form.blur(name))} options={opts as any} aria-label={f.label} {...common} />
      case 'slider': return <BongSlider value={value ?? 0} onChange={set} onChangeEnd={() => form.blur(name)} aria-label={f.label} {...common} />
      case 'rating': return <BongRating value={value ?? null} onChange={(v) => (set(v), form.blur(name))} aria-label={f.label} {...common} />
      case 'color': return <BongColorPicker value={value ?? null} onChange={set} aria-label={f.label} {...common} />
      case 'masked': return <BongMaskedInput mask={f.props?.mask ?? 'phoneVN'} value={value ?? ''} onChange={(raw) => set(raw)} onBlur={blur} {...common} />
      case 'otp': return <BongOtpInput value={value ?? ''} onChange={set} onComplete={() => form.blur(name)} aria-label={f.label} {...common} />
      case 'file': return <BongFileUpload value={value ?? []} onChange={(v) => (set(v), form.blur(name))} {...common} />
      case 'custom': return f.render?.({ name, value, onChange: set, onBlur: blur, invalid, disabled, form }) ?? null
      default: return null
    }
  }

  const renderField = (f: FormFieldSchema, name: string, scope: any, key: string): ReactNode => {
    if (f.visibleWhen && !f.visibleWhen(scope)) return null
    if (f.type === 'section')
      return (
        <BongGridItem key={key} span="full" className="mt-2 first:mt-0">
          <div className="border-b border-stroke-2 pb-1.5">
            <h3 className="m-0 text-400 font-semibold">{f.label}</h3>
            {f.description && <p className="m-0 mt-0.5 text-200 text-fg-3">{f.description}</p>}
          </div>
        </BongGridItem>
      )
    if (f.type === 'array') {
      const arr = form.array(name)
      const err = form.errors[name]
      const max = f.maxItems ?? Infinity
      return (
        <BongGridItem key={key} span="full" data-field={name}>
          <fieldset className="m-0 flex flex-col gap-2 rounded-lg border border-stroke-2 p-3" aria-describedby={err ? `${name}-err` : undefined}>
            <legend className="px-1 text-300 font-semibold">
              {f.label}
              {f.required || f.minItems ? <span className="ps-1 text-danger" aria-hidden>*</span> : null}
              <span className="ps-2 text-200 font-normal text-fg-3">{arr.items.length}{Number.isFinite(max) ? `/${max}` : ''}</span>
            </legend>
            {arr.items.map((item, i) => (
              <div key={i} className="relative rounded-md bg-surface-2 p-3" role="group" aria-label={`${f.label} ${i + 1}`}>
                <div className="mb-2 flex items-center gap-1">
                  <span className="text-200 font-semibold text-fg-2">{f.itemLabel?.(i, item) ?? `#${i + 1}`}</span>
                  <span className="flex-1" />
                  {!readOnly && (
                    <>
                      <BongButton size="small" appearance="subtle" icon="arrow-up" aria-label={tr('moveUp', `${f.label} ${i + 1}`)} disabled={i === 0} onClick={() => arr.move(i, i - 1)} />
                      <BongButton size="small" appearance="subtle" icon="arrow-down" aria-label={tr('moveDown', `${f.label} ${i + 1}`)} disabled={i === arr.items.length - 1} onClick={() => arr.move(i, i + 1)} />
                      <BongButton size="small" appearance="subtle" icon="delete" aria-label={tr('removeEntry', `${f.label} ${i + 1}`)} disabled={arr.items.length <= (f.minItems ?? 0)} onClick={() => arr.remove(i)} />
                    </>
                  )}
                </div>
                <BongGrid columns={columns} gap="m">
                  {(f.fields ?? []).map((sub) => renderField(sub, `${name}.${i}.${sub.name}`, item, `${name}.${i}.${sub.name}`))}
                </BongGrid>
              </div>
            ))}
            {err && <div id={`${name}-err`} role="alert" className="text-200 text-danger">{err}</div>}
            {!readOnly && arr.items.length < max && (
              <div>
                <BongButton size="small" icon="add" onClick={() => arr.append(f.newItem?.() ?? {})}>{f.addLabel ?? tr('addItem', f.label?.toLowerCase() ?? '')}</BongButton>
              </div>
            )}
          </fieldset>
        </BongGridItem>
      )
    }
    const req = !!f.required || isRequired(f.rules)
    const pending = form.validating[name]
    return (
      <BongGridItem key={key} span={f.span ?? (['textarea', 'checkbox-group', 'file'].includes(f.type) ? 'full' : undefined)} data-field={name}>
        <BongField
          label={f.type === 'checkbox' ? undefined : f.label}
          required={req}
          error={form.errors[name]}
          hint={pending ? tr('validating') : f.hint}
          orientation={labelPosition === 'left' ? 'horizontal' : 'vertical'}
          size={size}
        >
          {renderControl(f, name, scope)}
        </BongField>
      </BongGridItem>
    )
  }

  return (
    <form ref={root} id={id} noValidate onSubmit={submit} onReset={(e) => (e.preventDefault(), form.reset(), clearDraft())} className={cn('flex flex-col gap-4 font-sans', className)} aria-busy={form.submitting || undefined}>
      {showSummary && (
        <div ref={summaryRef} tabIndex={-1} className="outline-none">
          <BongMessageBar intent="error" layout="multiline" title={form.formError ?? tr('errorsToFix', errorList.length)}>
            {errorList.length > 0 && (
              <ul className="m-0 flex list-disc flex-col gap-0.5 ps-4.5">
                {errorList.map(([k, m]) => (
                  <li key={k}>
                    {arrayPrefix(k)}
                    <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-start font-sans text-inherit underline" onClick={() => root.current && focusField(k, root.current)}>
                      {m}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </BongMessageBar>
        </div>
      )}
      {draftInfo?.restoredAt && (
        <BongMessageBar intent="info" title={tr('draftRestored', time(draftInfo.restoredAt))} actions={<BongButton size="small" onClick={() => (clearDraft(), form.reset())}>{tr('draftDiscard')}</BongButton>} />
      )}
      {steps && (
        <BongStepper
          steps={steps.map((s, i) => ({ title: s.title, description: s.description, optional: s.optional, status: stepErrors.has(i) && i !== step ? 'error' : undefined }))}
          current={step}
          orientation={stepperOrientation}
          onStepClick={(i) => (i < step ? setStep(i) : undefined)}
        />
      )}
      {steps && (
        <h3 data-step-heading tabIndex={-1} className="m-0 text-500 font-semibold outline-none">
          <span className="sr-only">{tr('stepOf', step + 1, steps.length)}: </span>
          {steps[step].title}
        </h3>
      )}
      <BongGrid columns={columns} gap="m">
        {schema.filter((f) => !steps || steps[step].fields.includes(f.name || `section-${f.label}`) || steps[step].fields.includes(f.label ?? '')).map((f) => renderField(f, f.name, form.values, f.name || `section-${f.label}`))}
      </BongGrid>
      {!readOnly && (
        <div className={cn('flex flex-wrap items-center gap-2 border-t border-stroke-2 pt-3', stickyFooter && 'sticky bottom-0 z-[1] -mx-4 bg-surface px-4 pb-3')}>
          {steps && step > 0 && <BongButton icon="chevron-left" onClick={() => setStep(step - 1)}>{tr('prev')}</BongButton>}
          {steps && step < lastStep ? (
            <BongButton type="submit" appearance="primary" iconPosition="after" icon="chevron-right">{tr('next')}</BongButton>
          ) : (
            <BongButton type="submit" appearance="primary" loading={form.submitting}>{submitLabel ?? (steps ? tr('finish') : tr('save'))}</BongButton>
          )}
          {resetLabel !== false && !steps && <BongButton type="reset" disabled={!form.dirty || form.submitting}>{resetLabel ?? tr('resetChanges')}</BongButton>}
          {actions}
          <span className="flex-1" />
          <span className="text-200 text-fg-3" aria-live="polite">{steps && <span className="me-3">{tr('stepOf', step + 1, steps.length)}</span>}{form.dirty ? (draftInfo?.savedAt ? tr('draftSaved', time(draftInfo.savedAt)) : tr('unsaved')) : form.submitCount > 0 && !errorList.length && !form.formError ? tr('saved') : ''}</span>
        </div>
      )}
    </form>
  )
}
