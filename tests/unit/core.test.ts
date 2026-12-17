import { afterEach, describe, expect, it, vi } from 'vitest'
import { compile, evalAggregate, evalRow } from '../../src/bong-ui/core/expression'
import * as filtering from '../../src/bong-ui/core/filtering'
import { testGroup } from '../../src/bong-ui/core/filtering'
import { code128, parseBoolLoose, parseDateLoose, parseDelimited, parseNumberLoose, sanitizeCellHtml as sanitizeHtml } from '../../src/bong-ui/core/utils'
import { formatValue, compactNumber } from '../../src/bong-ui/datagrid/cells'
import { fmtMsg, getMessages } from '../../src/bong-ui/core/i18n'

describe('expression', () => {
  it.each([
    ['likelihood * impact', { likelihood: 4, impact: 5 }, 20],
    ['IF(actual > plan, "Vượt", "Đạt")', { actual: 5, plan: 3 }, 'Vượt'],
    ['ROUND([Tổn thất] / 1000000, 1)', { 'Tổn thất': 1250000 }, 1.3],
    ['2 + 3 * 4 ^ 2', {}, 50],
    ['-a + 10', { a: 3 }, 7],
    ['a >= 3 AND b < 2 OR c = "x"', { a: 3, b: 5, c: 'x' }, true],
    ['CONCAT(UPPER(name), " - ", LEN(name))', { name: 'hà' }, 'HÀ - 2'],
    ['COALESCE(x, 0) + 1', { x: null }, 1],
  ])('%s', (src, row, want) => expect(evalRow(src, row)).toEqual(want))
  it('aggregate', () => {
    expect(evalAggregate('SUM(actual) / SUM(plan)', [{ actual: 5, plan: 10 }, { actual: 3, plan: 6 }])).toBe(0.5)
    expect(evalAggregate('MAX(score) - MIN(score)', [{ score: 3 }, { score: 9 }, { score: 5 }])).toBe(6)
  })
  it('báo lỗi cú pháp, không dùng eval', () => {
    expect(() => compile('1 +')).toThrow()
    expect(() => evalRow('constructor.constructor("x")()', {})).toThrow()
  })
})

describe('filtering', () => {
  const acc = { raw: (r: any, f: string) => r[f], text: (r: any, f: string) => String(r[f] ?? ''), kind: (f: string) => (f === 'n' ? 'number' : f === 'd' ? 'date' : 'text') as any }
  const row = { n: 15, t: 'Rủi ro Tín dụng', d: new Date(2026, 11, 11) }
  it('AND, không phân biệt dấu', () =>
    expect(testGroup({ logic: 'and', conditions: [{ field: 'n', op: 'between', value: 10, value2: 20 }, { field: 't', op: 'contains', value: 'tin dung' }] } as any, row, acc)).toBe(true))
  it('OR lồng AND + ngày', () =>
    expect(testGroup({ logic: 'or', conditions: [{ field: 'n', op: 'gt', value: 100 }, { logic: 'and', conditions: [{ field: 'd', op: 'after', value: new Date(2026, 0, 1) }, { field: 't', op: 'startsWith', value: 'rui' }] }] } as any, row, acc)).toBe(true))
  it('tập giá trị', () => expect(testGroup({ logic: 'and', conditions: [{ field: 't', op: 'in', value: ['A', 'Rủi ro Tín dụng'] }] } as any, row, acc)).toBe(true))
})

describe('parse', () => {
  it.each([
    ['1.250.000', 'vi-VN', 1250000], ['1.250.000,5', 'vi-VN', 1250000.5], ['1,250,000.5', 'en-US', 1250000.5],
    ['1,5', 'vi-VN', 1.5], ['35%', 'vi-VN', 0.35], ['2.919.000.000 ₫', 'vi-VN', 2919000000], ['abc', 'vi-VN', null], ['3.5', 'vi-VN', 3.5],
  ])('số %s (%s)', (s, l, want) => expect(parseNumberLoose(s, l)).toBe(want))
  it('ngày', () => {
    expect(parseDateLoose('11/12/2026')?.toDateString()).toBe(new Date(2026, 11, 11).toDateString())
    expect(parseDateLoose('2026-12-11')?.toDateString()).toBe(new Date(2026, 11, 11).toDateString())
    expect(parseDateLoose('31/02/2026')).toBeNull()
  })
  it('bool', () => expect(parseBoolLoose('Có')).toBe(true))
  it('TSV / CSV', () => {
    expect(parseDelimited('a\tb\n"x\ny"\t2\n')).toEqual([['a', 'b'], ['x\ny', '2']])
    expect(parseDelimited('a;b;c\n1;2;3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']])
  })
  it('code128', () => expect(code128('RR-1024')!.bars.length).toBeGreaterThan(20))
  it('sanitizeHtml bỏ script / on*', () => {
    const s = sanitizeHtml('<b onclick="x()">a</b><script>alert(1)</script><a href="javascript:x">l</a>')
    expect(s).not.toMatch(/script|onclick|javascript:/i)
    expect(s).toContain('<b>a</b>')
  })
})

describe('format / i18n', () => {
  it('tiền & gọn', () => {
    expect(formatValue(1250000, 'currency', {}, 'vi-VN')).toMatch(/1\.250\.000/)
    expect(compactNumber(1_250_000_000)).toBe('1,3 tỷ')
    expect(formatValue(0.356, 'percent', {}, 'en-US')).toMatch(/35\.6%/)
  })
  it('messages', () => {
    expect(getMessages('en-US', { search: 'Find' }).search).toBe('Find')
    expect(fmtMsg('Có {0} dòng', 3)).toBe('Có 3 dòng')
  })
})

describe('bộ lọc mở rộng', () => {
  const { testGroup, isActive, relativeRange, describe: say, safeRegex } = filtering
  const acc = {
    raw: (r: any, f: string) => r[f],
    text: (r: any, f: string) => String(r[f] ?? ''),
    kind: (f: string) => (f === 'n' ? 'number' : f === 'd' ? 'date' : 'text') as any,
  }
  const rows = [
    { s: 'Tín dụng', n: 5, d: new Date(2026, 11, 15) },
    { s: 'Vận hành', n: 12, d: new Date(2026, 11, 1) },
    { s: 'Thị trường', n: 20, d: new Date(2026, 10, 20) },
  ]
  const hit = (g: any) => rows.filter((r) => testGroup(g, r, acc)).map((r) => r.s)
  afterEach(() => vi.useRealTimers())

  it('NOT nhóm (nand / nor)', () => {
    const conds = [{ field: 'n', op: 'gt', value: 6 }, { field: 'n', op: 'lt', value: 15 }]
    expect(hit({ logic: 'and', conditions: conds })).toEqual(['Vận hành'])
    expect(hit({ logic: 'and', not: true, conditions: conds })).toEqual(['Tín dụng', 'Thị trường'])
    expect(hit({ logic: 'or', not: true, conditions: [{ field: 'n', op: 'lt', value: 6 }, { field: 'n', op: 'gt', value: 15 }] })).toEqual(['Vận hành'])
  })
  it('điều kiện tạm tắt không áp dụng', () => {
    const c = { field: 'n', op: 'gt', value: 100, disabled: true } as const
    expect(isActive(c)).toBe(false)
    expect(hit({ logic: 'and', conditions: [c] })).toHaveLength(3)
  })
  it('ngoài khoảng, danh sách, biểu thức', () => {
    expect(hit({ logic: 'and', conditions: [{ field: 'n', op: 'notBetween', value: 6, value2: 15 }] })).toEqual(['Tín dụng', 'Thị trường'])
    expect(hit({ logic: 'and', conditions: [{ field: 's', op: 'in', value: 'tin dung, thi truong' }] })).toEqual(['Tín dụng', 'Thị trường'])
    expect(hit({ logic: 'and', conditions: [{ field: 's', op: 'notIn', value: 'Vận hành' }] })).toEqual(['Tín dụng', 'Thị trường'])
    expect(hit({ logic: 'and', conditions: [{ field: 's', op: 'matches', value: '^th' }] })).toEqual(['Thị trường'])
    expect(safeRegex('([')).toBeNull()
    expect(isActive({ field: 's', op: 'matches', value: '([' })).toBe(false)
  })
  it('ngày tương đối theo hôm nay', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 15, 10))
    expect(hit({ logic: 'and', conditions: [{ field: 'd', op: 'today' }] })).toEqual(['Tín dụng'])
    expect(hit({ logic: 'and', conditions: [{ field: 'd', op: 'thisMonth' }] })).toEqual(['Tín dụng', 'Vận hành'])
    expect(hit({ logic: 'and', conditions: [{ field: 'd', op: 'lastMonth' }] })).toEqual(['Thị trường'])
    expect(hit({ logic: 'and', conditions: [{ field: 'd', op: 'lastNDays', value: 15 }] })).toEqual(['Tín dụng', 'Vận hành'])
    expect(hit({ logic: 'and', conditions: [{ field: 'd', op: 'past' }] })).toEqual(['Vận hành', 'Thị trường'])
    // tuần bắt đầu thứ Hai: 15/12/2026 là thứ Ba → tuần 14–20/12
    const [a, b] = relativeRange('thisWeek', 0)!
    expect([new Date(a).getDate(), new Date(b).getDate()]).toEqual([14, 20])
  })
  it('diễn giải có KHÔNG và n ngày', () => {
    const txt = say({ logic: 'or', not: true, conditions: [{ field: 'd', op: 'lastNDays', value: 7 }, { field: 'n', op: 'gt', value: 3 }] }, (f) => f, (o) => ({ lastNDays: 'Trong N ngày qua', gt: 'Lớn hơn' } as any)[o], (_f, v) => String(v))
    expect(txt).toBe('KHÔNG (d trong 7 ngày qua · HOẶC · n lớn hơn 3)')
  })
})
