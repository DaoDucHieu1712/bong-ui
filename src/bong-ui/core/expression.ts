/**
 * Bộ tính công thức an toàn (không dùng eval / new Function).
 *
 * Cột tính toán:   expression: 'likelihood * impact'
 *                  expression: 'IF(actual > plan, "Vượt", "Đạt")'
 * Tổng hợp nhóm:   aggregateExpression: 'SUM(actual) / SUM(plan)'
 *
 * Hỗ trợ: số, "chuỗi", field (chữ / số / _ / tiếng Việt, hoặc [Tên có dấu cách]),
 * + - * / % ^, & (nối chuỗi), so sánh = <> != > < >= <=, AND OR NOT,
 * hàm: IF ROUND ABS MIN MAX SUM AVG COUNT LEN UPPER LOWER CONCAT TODAY YEAR MONTH DAY DAYS COALESCE.
 */

type Tok =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }
  | { t: 'lp' }
  | { t: 'rp' }
  | { t: 'comma' }

export type Ast =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'ref'; name: string }
  | { k: 'un'; op: string; a: Ast }
  | { k: 'bin'; op: string; a: Ast; b: Ast }
  | { k: 'call'; fn: string; args: Ast[] }

export class ExprError extends Error {}

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  const isIdStart = (c: string) => /[\p{L}_]/u.test(c)
  const isId = (c: string) => /[\p{L}\p{N}_.]/u.test(c)
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) { i++; continue }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      let j = i
      while (j < src.length && /[0-9.]/.test(src[j])) j++
      if (/[eE]/.test(src[j] ?? '')) { j++; if (/[+-]/.test(src[j] ?? '')) j++; while (/[0-9]/.test(src[j] ?? '')) j++ }
      out.push({ t: 'num', v: Number(src.slice(i, j)) })
      i = j
      continue
    }
    if (c === '"' || c === "'") {
      let j = i + 1
      let s = ''
      while (j < src.length && src[j] !== c) { s += src[j]; j++ }
      if (j >= src.length) throw new ExprError('Thiếu dấu đóng chuỗi')
      out.push({ t: 'str', v: s })
      i = j + 1
      continue
    }
    if (c === '[') {
      const j = src.indexOf(']', i)
      if (j < 0) throw new ExprError('Thiếu dấu ]')
      out.push({ t: 'id', v: src.slice(i + 1, j).trim() })
      i = j + 1
      continue
    }
    if (isIdStart(c)) {
      let j = i
      while (j < src.length && isId(src[j])) j++
      out.push({ t: 'id', v: src.slice(i, j) })
      i = j
      continue
    }
    const two = src.slice(i, i + 2)
    if (['>=', '<=', '<>', '!=', '==', '&&', '||'].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue }
    if ('+-*/%^&=<>!'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue }
    if (c === '(') { out.push({ t: 'lp' }); i++; continue }
    if (c === ')') { out.push({ t: 'rp' }); i++; continue }
    if (c === ',' || c === ';') { out.push({ t: 'comma' }); i++; continue }
    throw new ExprError(`Ký tự không hợp lệ: ${c}`)
  }
  return out
}

const PREC: Record<string, number> = {
  OR: 1, '||': 1, AND: 2, '&&': 2,
  '=': 3, '==': 3, '<>': 3, '!=': 3, '>': 3, '<': 3, '>=': 3, '<=': 3,
  '&': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6, '^': 7,
}

export function parse(src: string): Ast {
  const toks = tokenize(src)
  let p = 0
  const peek = () => toks[p]
  const binOp = (tk?: Tok) => (tk?.t === 'op' ? tk.v : tk?.t === 'id' && /^(AND|OR)$/i.test(tk.v) ? tk.v.toUpperCase() : null)

  function primary(): Ast {
    const tk = toks[p++]
    if (!tk) throw new ExprError('Công thức chưa hoàn chỉnh')
    if (tk.t === 'num') return { k: 'num', v: tk.v }
    if (tk.t === 'str') return { k: 'str', v: tk.v }
    if (tk.t === 'op' && (tk.v === '-' || tk.v === '+' || tk.v === '!')) return { k: 'un', op: tk.v, a: unary() }
    if (tk.t === 'id' && /^NOT$/i.test(tk.v)) return { k: 'un', op: '!', a: unary() }
    if (tk.t === 'lp') {
      const e = expr(0)
      if (toks[p++]?.t !== 'rp') throw new ExprError('Thiếu dấu )')
      return e
    }
    if (tk.t === 'id') {
      if (peek()?.t === 'lp') {
        p++
        const args: Ast[] = []
        if (peek()?.t !== 'rp') {
          do args.push(expr(0))
          while (peek()?.t === 'comma' && ++p)
        }
        if (toks[p++]?.t !== 'rp') throw new ExprError(`Thiếu dấu ) sau ${tk.v}(`)
        return { k: 'call', fn: tk.v.toUpperCase(), args }
      }
      if (/^(TRUE|FALSE)$/i.test(tk.v)) return { k: 'num', v: /^TRUE$/i.test(tk.v) ? 1 : 0 }
      return { k: 'ref', name: tk.v }
    }
    throw new ExprError('Cú pháp không hợp lệ')
  }
  function unary(): Ast {
    return primary()
  }
  function expr(minPrec: number): Ast {
    let left = unary()
    for (;;) {
      const op = binOp(peek())
      if (!op || PREC[op] === undefined || PREC[op] < minPrec) break
      p++
      const right = expr(op === '^' ? PREC[op] : PREC[op] + 1)
      left = { k: 'bin', op, a: left, b: right }
    }
    return left
  }
  const ast = expr(0)
  if (p < toks.length) throw new ExprError('Thừa ký tự ở cuối công thức')
  return ast
}

const num = (v: any) => (v === null || v === undefined || v === '' ? 0 : typeof v === 'number' ? v : v instanceof Date ? +v : Number(v))
const flat = (args: any[]) => args.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== '')
const toDate = (v: any) => (v instanceof Date ? v : new Date(v))

const FUNCS: Record<string, (...a: any[]) => any> = {
  IF: (c, a, b) => (c ? a : b),
  ROUND: (v, d = 0) => { const f = 10 ** num(d); return Math.round(num(v) * f) / f },
  ABS: (v) => Math.abs(num(v)),
  MIN: (...a) => Math.min(...flat(a).map(num)),
  MAX: (...a) => Math.max(...flat(a).map(num)),
  SUM: (...a) => flat(a).reduce((s, v) => s + num(v), 0),
  AVG: (...a) => { const f = flat(a); return f.length ? f.reduce((s, v) => s + num(v), 0) / f.length : null },
  COUNT: (...a) => flat(a).length,
  LEN: (s) => String(s ?? '').length,
  UPPER: (s) => String(s ?? '').toLocaleUpperCase('vi'),
  LOWER: (s) => String(s ?? '').toLocaleLowerCase('vi'),
  CONCAT: (...a) => a.map((x) => x ?? '').join(''),
  COALESCE: (...a) => a.find((x) => x !== null && x !== undefined && x !== ''),
  TODAY: () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) },
  YEAR: (d) => toDate(d).getFullYear(),
  MONTH: (d) => toDate(d).getMonth() + 1,
  DAY: (d) => toDate(d).getDate(),
  DAYS: (a, b) => Math.round((+toDate(a) - +toDate(b)) / 86400000),
}

/** resolve(name) → giá trị field (dòng) hoặc mảng giá trị (tổng hợp) */
export function evaluate(ast: Ast, resolve: (name: string) => any): any {
  switch (ast.k) {
    case 'num': return ast.v
    case 'str': return ast.v
    case 'ref': return resolve(ast.name)
    case 'un': {
      const v = evaluate(ast.a, resolve)
      return ast.op === '-' ? -num(v) : ast.op === '!' ? !v : num(v)
    }
    case 'bin': {
      if (ast.op === 'AND' || ast.op === '&&') return !!evaluate(ast.a, resolve) && !!evaluate(ast.b, resolve)
      if (ast.op === 'OR' || ast.op === '||') return !!evaluate(ast.a, resolve) || !!evaluate(ast.b, resolve)
      const a = evaluate(ast.a, resolve)
      const b = evaluate(ast.b, resolve)
      switch (ast.op) {
        case '+': return num(a) + num(b)
        case '-': return num(a) - num(b)
        case '*': return num(a) * num(b)
        case '/': return num(b) === 0 ? null : num(a) / num(b)
        case '%': return num(a) % num(b)
        case '^': return num(a) ** num(b)
        case '&': return `${a ?? ''}${b ?? ''}`
        case '=': case '==': return a instanceof Date || b instanceof Date ? +toDate(a) === +toDate(b) : a == b
        case '<>': case '!=': return a != b
        case '>': return num(a) > num(b)
        case '<': return num(a) < num(b)
        case '>=': return num(a) >= num(b)
        case '<=': return num(a) <= num(b)
      }
      return null
    }
    case 'call': {
      const fn = FUNCS[ast.fn]
      if (!fn) throw new ExprError(`Hàm không tồn tại: ${ast.fn}`)
      if (ast.fn === 'IF') return evaluate(ast.args[0], resolve) ? evaluate(ast.args[1], resolve) : ast.args[2] ? evaluate(ast.args[2], resolve) : null
      return fn(...ast.args.map((x) => evaluate(x, resolve)))
    }
  }
}

const cache = new Map<string, Ast | ExprError>()
export function compile(src: string): Ast {
  let hit = cache.get(src)
  if (!hit) {
    try { hit = parse(src) } catch (e) { hit = e instanceof ExprError ? e : new ExprError(String(e)) }
    cache.set(src, hit)
  }
  if (hit instanceof ExprError) throw hit
  return hit
}

/** Liệt kê field được tham chiếu (để kiểm tra công thức) */
export function refsOf(ast: Ast, out = new Set<string>()): Set<string> {
  if (ast.k === 'ref') out.add(ast.name)
  else if (ast.k === 'un') refsOf(ast.a, out)
  else if (ast.k === 'bin') { refsOf(ast.a, out); refsOf(ast.b, out) }
  else if (ast.k === 'call') ast.args.forEach((a) => refsOf(a, out))
  return out
}

/** Tính công thức trên 1 dòng */
export function evalRow(src: string, row: Record<string, any>, aliases?: Record<string, string>): any {
  const ast = compile(src)
  return evaluate(ast, (name) => row[aliases?.[name] ?? name])
}

/** Tính công thức tổng hợp trên nhiều dòng: SUM(actual) / SUM(plan) */
export function evalAggregate(src: string, rows: Record<string, any>[], getter?: (row: any, key: string) => any): any {
  const ast = compile(src)
  return evaluate(ast, (name) => rows.map((r) => (getter ? getter(r, name) : r[name])))
}
