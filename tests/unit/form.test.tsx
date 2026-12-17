import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BongForm, getPath, setPath, useBongForm, validateSync, wildcard, type Rule } from '../../src/bong-ui'

describe('quy tắc', () => {
  const v = (value: any, rules: Rule[], values = {}) => validateSync(value, rules, values, 'Email')
  it('required + định dạng bỏ qua giá trị rỗng', () => {
    expect(v('', [{ type: 'required' }])).toBe('Email là bắt buộc')
    expect(v([], [{ type: 'required' }])).toBe('Email là bắt buộc')
    expect(v(false, [{ type: 'required' }])).toBe('Email là bắt buộc')
    expect(v('', [{ type: 'email' }])).toBeUndefined()
    expect(v('a@b', [{ type: 'email' }])).toBe('Email không hợp lệ')
    expect(v('an@lgcns.com', [{ type: 'email' }])).toBeUndefined()
  })
  it('định dạng Việt Nam', () => {
    expect(v('0912345678', [{ type: 'phoneVN' }])).toBeUndefined()
    expect(v('0212345678', [{ type: 'phoneVN' }])).toMatch(/không hợp lệ/)
    expect(v('001203004567', [{ type: 'cccd' }])).toBeUndefined()
    expect(v('0123456789-001', [{ type: 'taxCode' }])).toBeUndefined()
    expect(v('012345678', [{ type: 'taxCode' }])).toMatch(/10 hoặc 13/)
  })
  it('min / max / match / custom', () => {
    expect(validateSync(5, [{ type: 'min', value: 10 }], {}, 'Số lượng')).toBe('Số lượng tối thiểu 10')
    expect(validateSync('x', [{ type: 'match', field: 'pw', message: 'Không khớp' }], { pw: 'y' })).toBe('Không khớp')
    expect(validateSync(3, [{ type: 'custom', validate: (x) => (x % 2 ? 'Phải chẵn' : true) }], {})).toBe('Phải chẵn')
  })
  it('đường dẫn', () => {
    const o = setPath({ a: [{ b: 1 }] }, 'a.0.b', 2)
    expect(getPath(o, 'a.0.b')).toBe(2)
    expect(getPath(setPath({}, 'x.0.y', 'z'), 'x')).toEqual([{ y: 'z' }])
    expect(wildcard('contacts.12.email')).toBe('contacts.*.email')
  })
})

describe('useBongForm', () => {
  afterEach(() => vi.useRealTimers())
  it('gửi khi lỗi → không gọi onSubmit, trả lỗi; trường ẩn được bỏ qua', async () => {
    const onSubmit = vi.fn()
    const { result } = renderHook(() =>
      useBongForm({
        initialValues: { name: '', vip: false, code: '' },
        rules: { name: [{ type: 'required' }], code: [{ type: 'required' }] },
        labels: { name: 'Tên' },
        isActive: (n, vals) => n !== 'code' || vals.vip,
        onSubmit,
      }),
    )
    let res: any
    await act(async () => { res = await result.current.submit() })
    expect(res.ok).toBe(false)
    expect(result.current.errors).toEqual({ name: 'Tên là bắt buộc' })
    expect(onSubmit).not.toHaveBeenCalled()
    act(() => result.current.setValue('name', 'An'))
    expect(result.current.errors).toEqual({})
    await act(async () => { res = await result.current.submit() })
    expect(res.ok).toBe(true)
    expect(onSubmit).toHaveBeenCalledWith({ name: 'An', vip: false, code: '' })
    expect(result.current.dirty).toBe(false) // đã lưu → mốc mới
  })
  it('kiểm tra bất đồng bộ: debounce, huỷ lần cũ', async () => {
    vi.useFakeTimers()
    const calls: string[] = []
    const { result } = renderHook(() =>
      useBongForm({
        initialValues: { code: '' },
        mode: 'change',
        rules: { code: [{ type: 'async', debounce: 300, validate: async (v) => (calls.push(v), v === 'RR-1' ? 'Mã đã tồn tại' : undefined) }] },
      }),
    )
    act(() => result.current.setValue('code', 'R'))
    act(() => result.current.setValue('code', 'RR-1'))
    expect(result.current.validating.code).toBe(true)
    await act(async () => { await vi.advanceTimersByTimeAsync(350) })
    expect(calls).toEqual(['RR-1'])
    expect(result.current.errors.code).toBe('Mã đã tồn tại')
    expect(result.current.validating.code).toBe(false)
  })
  it('mảng: xoá phần tử dời lỗi theo', async () => {
    const { result } = renderHook(() => useBongForm({ initialValues: { list: [{ e: '' }, { e: 'ok' }, { e: '' }] }, rules: { 'list.*.e': [{ type: 'required' }] } }))
    await act(async () => { await result.current.submit() })
    expect(Object.keys(result.current.errors).sort()).toEqual(['list.0.e', 'list.2.e'])
    act(() => result.current.array('list').remove(0))
    expect(Object.keys(result.current.errors)).toEqual(['list.1.e'])
  })
  it('lỗi từ server', async () => {
    const { result } = renderHook(() => useBongForm({ initialValues: { email: 'a@b.vn' }, onSubmit: async () => ({ errors: { email: 'Email đã được dùng' }, message: 'Không lưu được' }) }))
    await act(async () => { await result.current.submit() })
    expect(result.current.errors.email).toBe('Email đã được dùng')
    expect(result.current.formError).toBe('Không lưu được')
  })
})

describe('BongForm', () => {
  it('render schema, tóm tắt lỗi, trường điều kiện', async () => {
    const onSubmit = vi.fn()
    render(
      <BongForm
        initialValues={{ name: '', type: 'person', company: '' }}
        onSubmit={onSubmit}
        schema={[
          { name: 'name', type: 'text', label: 'Họ tên', required: true },
          { name: 'type', type: 'radio', label: 'Loại', options: [{ label: 'Cá nhân', value: 'person' }, { label: 'Tổ chức', value: 'org' }] },
          { name: 'company', type: 'text', label: 'Tên tổ chức', required: true, visibleWhen: (v) => v.type === 'org' },
        ]}
      />,
    )
    expect(screen.queryByLabelText(/Tên tổ chức/)).toBeNull()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Lưu' })) })
    expect(screen.getByText('Có 1 lỗi cần sửa')).toBeTruthy()
    expect(onSubmit).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText(/Họ tên/), { target: { value: 'Đào Đức Hiếu' } })
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Lưu' })) })
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})
