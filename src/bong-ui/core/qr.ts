/**
 * Bộ mã hoá QR Code (ISO/IEC 18004), chế độ byte (UTF-8), phiên bản 1–40, mức sửa lỗi L / M / Q / H.
 * Viết lại theo thuật toán của thư viện qrcodegen (Project Nayuki, MIT) — không phụ thuộc ngoài.
 */

export type QrEcc = 'L' | 'M' | 'Q' | 'H'

export interface QrMatrix {
  /** Số ô mỗi cạnh (chưa gồm lề) */
  size: number
  version: number
  ecc: QrEcc
  mask: number
  /** modules[y][x] = true là ô tối */
  modules: boolean[][]
}

const ECC_IDX: Record<QrEcc, number> = { L: 0, M: 1, Q: 2, H: 3 }
const FORMAT_BITS: Record<QrEcc, number> = { L: 1, M: 0, Q: 3, H: 2 }
const ECC_PER_BLOCK = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
]
const NUM_BLOCKS = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
]

const rawModules = (ver: number) => {
  let r = (16 * ver + 128) * ver + 64
  if (ver >= 2) {
    const na = Math.floor(ver / 7) + 2
    r -= (25 * na - 10) * na - 55
    if (ver >= 7) r -= 36
  }
  return r
}
const dataCodewords = (ver: number, e: number) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[e][ver] * NUM_BLOCKS[e][ver]

// ─────────── Reed–Solomon trên GF(2^8), đa thức 0x11D
const gfMul = (x: number, y: number) => {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z & 0xff
}
function rsDivisor(degree: number) {
  const r = new Array<number>(degree).fill(0)
  r[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = gfMul(r[j], root)
      if (j + 1 < r.length) r[j] ^= r[j + 1]
    }
    root = gfMul(root, 0x02)
  }
  return r
}
function rsRemainder(data: number[], div: number[]) {
  const r = div.map(() => 0)
  for (const b of data) {
    const f = b ^ (r.shift() as number)
    r.push(0)
    div.forEach((c, i) => (r[i] ^= gfMul(c, f)))
  }
  return r
}

const utf8 = (s: string) => Array.from(new TextEncoder().encode(s))

export interface QrOptions {
  ecc?: QrEcc
  /** Tự nâng mức sửa lỗi nếu không làm tăng phiên bản. Mặc định true */
  boostEcc?: boolean
  minVersion?: number
  maxVersion?: number
  /** 0–7, hoặc -1 tự chọn mặt nạ có điểm phạt thấp nhất (mặc định) */
  mask?: number
}

/** Mã hoá chuỗi thành ma trận QR */
export function encodeQr(text: string, { ecc = 'M', boostEcc = true, minVersion = 1, maxVersion = 40, mask = -1 }: QrOptions = {}): QrMatrix {
  const bytes = utf8(text)
  const ccBits = (v: number) => (v < 10 ? 8 : 16)
  let ver = minVersion
  let e = ECC_IDX[ecc]
  for (; ; ver++) {
    if (ver > maxVersion) throw new RangeError('Dữ liệu quá dài cho mã QR')
    if (4 + ccBits(ver) + bytes.length * 8 <= dataCodewords(ver, e) * 8) break
  }
  const used = 4 + ccBits(ver) + bytes.length * 8
  if (boostEcc) for (let k = e + 1; k <= 3; k++) if (used <= dataCodewords(ver, k) * 8) e = k
  const eccName = (['L', 'M', 'Q', 'H'] as QrEcc[])[e]

  // ── luồng bit
  const bits: number[] = []
  const put = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }
  put(0b0100, 4)
  put(bytes.length, ccBits(ver))
  bytes.forEach((b) => put(b, 8))
  const cap = dataCodewords(ver, e) * 8
  put(0, Math.min(4, cap - bits.length))
  put(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0))

  // ── thêm mã sửa lỗi + xen kẽ khối
  const nBlocks = NUM_BLOCKS[e][ver]
  const blockEcc = ECC_PER_BLOCK[e][ver]
  const raw = Math.floor(rawModules(ver) / 8)
  const nShort = nBlocks - (raw % nBlocks)
  const shortLen = Math.floor(raw / nBlocks)
  const div = rsDivisor(blockEcc)
  const blocks: number[][] = []
  for (let i = 0, k = 0; i < nBlocks; i++) {
    const dat = data.slice(k, k + shortLen - blockEcc + (i < nShort ? 0 : 1))
    k += dat.length
    const ec = rsRemainder(dat, div)
    if (i < nShort) dat.push(0)
    blocks.push(dat.concat(ec))
  }
  const all: number[] = []
  for (let i = 0; i < blocks[0].length; i++)
    for (let j = 0; j < blocks.length; j++) if (i !== shortLen - blockEcc || j >= nShort) all.push(blocks[j][i])

  // ── vẽ
  const size = ver * 4 + 17
  const mod = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const fn = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const setF = (x: number, y: number, dark: boolean) => ((mod[y][x] = dark), (fn[y][x] = true))
  for (let i = 0; i < size; i++) (setF(6, i, i % 2 === 0), setF(i, 6, i % 2 === 0))
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy))
        const x = cx + dx
        const y = cy + dy
        if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, d !== 2 && d !== 4)
      }
  }
  finder(3, 3)
  finder(size - 4, 3)
  finder(3, size - 4)
  const align: number[] = []
  if (ver > 1) {
    const n = Math.floor(ver / 7) + 2
    const step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2
    for (let pos = size - 7; align.length < n - 1; pos -= step) align.unshift(pos)
    align.unshift(6)
  }
  align.forEach((ay, i) =>
    align.forEach((ax, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
    }),
  )
  const drawFormat = (m: number) => {
    const d = (FORMAT_BITS[eccName] << 3) | m
    let rem = d
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const b = ((d << 10) | rem) ^ 0x5412
    const bit = (i: number) => ((b >>> i) & 1) !== 0
    for (let i = 0; i <= 5; i++) setF(8, i, bit(i))
    setF(8, 7, bit(6))
    setF(8, 8, bit(7))
    setF(7, 8, bit(8))
    for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i))
    setF(8, size - 8, true)
  }
  drawFormat(0)
  if (ver >= 7) {
    let rem = ver
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const b = (ver << 12) | rem
    for (let i = 0; i < 18; i++) {
      const dark = ((b >>> i) & 1) !== 0
      const a = size - 11 + (i % 3)
      const c = Math.floor(i / 3)
      setF(a, c, dark)
      setF(c, a, dark)
    }
  }
  // dữ liệu theo đường zigzag
  let bi = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let v = 0; v < size; v++)
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const up = ((right + 1) & 2) === 0
        const y = up ? size - 1 - v : v
        if (!fn[y][x] && bi < all.length * 8) {
          mod[y][x] = ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0
          bi++
        }
      }
  }

  const applyMask = (m: number) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (fn[y][x]) continue
        let inv: boolean
        switch (m) {
          case 0: inv = (x + y) % 2 === 0; break
          case 1: inv = y % 2 === 0; break
          case 2: inv = x % 3 === 0; break
          case 3: inv = (x + y) % 3 === 0; break
          case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break
          case 5: inv = ((x * y) % 2) + ((x * y) % 3) === 0; break
          case 6: inv = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break
          default: inv = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
        }
        if (inv) mod[y][x] = !mod[y][x]
      }
  }
  const penalty = () => {
    let p = 0
    const line = (get: (i: number, j: number) => boolean) => {
      for (let i = 0; i < size; i++) {
        let run = 1
        for (let j = 1; j <= size; j++) {
          if (j < size && get(i, j) === get(i, j - 1)) run++
          else {
            if (run >= 5) p += run - 2
            run = 1
          }
        }
        for (let j = 0; j + 10 < size; j++) {
          const s = Array.from({ length: 11 }, (_, k) => (get(i, j + k) ? 1 : 0)).join('')
          if (s === '10111010000' || s === '00001011101') p += 40
        }
      }
    }
    line((y, x) => mod[y][x])
    line((x, y) => mod[y][x])
    let dark = 0
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (mod[y][x]) dark++
        if (x < size - 1 && y < size - 1 && mod[y][x] === mod[y][x + 1] && mod[y][x] === mod[y + 1][x] && mod[y][x] === mod[y + 1][x + 1]) p += 3
      }
    const total = size * size
    p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10
    return p
  }
  let best = mask
  if (best < 0) {
    let min = Infinity
    for (let m = 0; m < 8; m++) {
      applyMask(m)
      drawFormat(m)
      const pen = penalty()
      if (pen < min) (min = pen), (best = m)
      applyMask(m)
    }
  }
  applyMask(best)
  drawFormat(best)
  return { size, version: ver, ecc: eccName, mask: best, modules: mod }
}

/** Đường SVG (một path) cho các ô tối, gộp ô liền nhau theo hàng */
export function qrPath(q: QrMatrix, margin = 0) {
  let d = ''
  for (let y = 0; y < q.size; y++) {
    let x = 0
    while (x < q.size) {
      if (!q.modules[y][x]) { x++; continue }
      let w = 1
      while (x + w < q.size && q.modules[y][x + w]) w++
      d += `M${x + margin},${y + margin}h${w}v1h-${w}z`
      x += w
    }
  }
  return d
}

/** Chuỗi SVG hoàn chỉnh — để lưu tệp hoặc nhúng email */
export function qrToSvg(text: string, { ecc = 'M', margin = 4, fg = '#000', bg = '#fff' }: { ecc?: QrEcc; margin?: number; fg?: string; bg?: string } = {}) {
  const q = encodeQr(text, { ecc })
  const n = q.size + margin * 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${bg}"/><path d="${qrPath(q, margin)}" fill="${fg}"/></svg>`
}
