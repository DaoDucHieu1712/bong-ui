/**
 * Hợp đồng quy tắc client ↔ server: chạy validateSync (client) trên các ca trong server/contracts/rule-cases.json
 * và so với "expected". Bộ test C# (Bong.Server.Tests/RuleParityTests) kiểm tra CÙNG tệp → hai bên không lệch.
 * Cập nhật expected khi cố ý đổi thông báo: UPDATE_CONTRACT=1 npx vitest run tests/unit/contract.test.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fromProblemDetails, ruleContract, validateSync } from '../../src/bong-ui/form/rules'

const contract = JSON.parse(readFileSync('server/contracts/risk-create.rules.json', 'utf8'))
const casesPath = 'server/contracts/rule-cases.json'
const file = JSON.parse(readFileSync(casesPath, 'utf8'))

describe('rule contract parity', () => {
  const { rules, labels } = ruleContract(contract)
  const results = file.cases.map((c: any) => ({
    ...c,
    expected: Object.fromEntries(
      ['vi-VN', 'en-US'].map((loc) => [loc, validateSync(c.value, rules[c.field], c.model ?? {}, labels[c.field], loc) ?? null]),
    ),
  }))
  if (process.env.UPDATE_CONTRACT) writeFileSync(casesPath, JSON.stringify({ ...file, cases: results }, null, 2) + '\n')
  for (const r of results)
    it(`${r.field} = ${JSON.stringify(r.value)}`, () => {
      const stored = file.cases.find((c: any) => c.field === r.field && JSON.stringify(c.value) === JSON.stringify(r.value))
      expect(r.expected).toEqual(stored.expected)
    })
})

describe('fromProblemDetails', () => {
  it('PascalCase + index → đường dẫn form', () => {
    expect(fromProblemDetails({ title: 'x', errors: { Title: ['A'], 'Actions[1].Owner': ['B'] } })).toEqual({ errors: { title: 'A', 'actions.1.owner': 'B' }, message: undefined })
    expect(fromProblemDetails({ title: 'Conflict', detail: 'Mã đã tồn tại' })).toEqual({ errors: undefined, message: 'Mã đã tồn tại' })
  })
})
