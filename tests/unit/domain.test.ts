import { describe, expect, it } from 'vitest'
import { daysBetween, ganttRange, isLate, moveKanbanItem, pivot, riskLevel, riskScore } from '../../src/bong-ui/domain/logic'

describe('risk', () => {
  it('score và mức', () => {
    expect(riskScore(5, 5)).toBe(25)
    expect(riskLevel(4).level).toBe(1)
    expect(riskLevel(5).level).toBe(2)
    expect(riskLevel(12).level).toBe(3)
    expect(riskLevel(16).level).toBe(4)
    expect(riskLevel(25).level).toBe(5)
  })
})

describe('pivot', () => {
  const data = [
    { d: 'A', c: 'x', q: 'Q1', v: 10 },
    { d: 'A', c: 'x', q: 'Q2', v: 20 },
    { d: 'A', c: 'y', q: 'Q1', v: 30 },
    { d: 'B', c: 'x', q: 'Q1', v: 40 },
  ]
  it('tổng phụ và tổng cộng', () => {
    const r = pivot(data, { rows: ['d', 'c'], column: 'q', value: 'v', aggregate: 'sum' })
    expect(r.columns).toEqual(['Q1', 'Q2'])
    expect(r.grandTotal).toBe(100)
    expect(r.columnTotals.Q1).toBe(80)
    const a = r.rows.find((x) => x.depth === 0 && x.label === 'A')!
    expect(a.total).toBe(60)
    expect(a.leaf).toBe(false)
  })
  it('trung bình tính lại từ dữ liệu gốc, không lấy TB của TB', () => {
    const r = pivot(data, { rows: ['d'], value: 'v', aggregate: 'avg' })
    expect(r.rows.find((x) => x.label === 'A')!.total).toBe(20)
    expect(r.grandTotal).toBe(25)
  })
  it('đếm', () => {
    expect(pivot(data, { rows: ['d'], aggregate: 'count' }).grandTotal).toBe(4)
  })
})

describe('gantt', () => {
  it('khoảng thời gian có lề và trễ hạn', () => {
    const t = [{ start: new Date(2026, 0, 10), end: new Date(2026, 0, 20) }]
    const [a, b] = ganttRange(t, 'day')
    expect(a <= t[0].start && b >= t[0].end).toBe(true)
    expect(daysBetween(new Date(2026, 0, 1), new Date(2026, 0, 31))).toBe(30)
    expect(isLate({ end: new Date(2026, 0, 5), progress: 0.5 }, new Date(2026, 0, 6))).toBe(true)
    expect(isLate({ end: new Date(2026, 0, 5), progress: 1 }, new Date(2026, 0, 6))).toBe(false)
  })
})

describe('kanban', () => {
  const items = [
    { id: '1', column: 'a' }, { id: '2', column: 'a' }, { id: '3', column: 'b' },
  ]
  it('chuyển cột và vị trí', () => {
    const r = moveKanbanItem(items, '1', 'b', 0)
    expect(r.filter((i) => i.column === 'b').map((i) => i.id)).toEqual(['1', '3'])
    const r2 = moveKanbanItem(items, '1', 'a', 1)
    expect(r2.filter((i) => i.column === 'a').map((i) => i.id)).toEqual(['2', '1'])
    expect(moveKanbanItem(items, '3', 'a', 9).filter((i) => i.column === 'a').map((i) => i.id)).toEqual(['1', '2', '3'])
  })
})
