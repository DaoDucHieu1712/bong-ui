/**
 * Xử lý ảnh phía trình duyệt (không thư viện ngoài): đọc kích thước, nén / thu nhỏ, cắt + xoay + lật.
 * Dùng canvas; EXIF orientation được trình duyệt áp dụng sẵn khi vẽ (imageOrientation: from-image).
 */

export type ImageSource = string | Blob

export interface ImageInfo {
  width: number
  height: number
  /** byte, chỉ có khi nguồn là Blob / File */
  size?: number
  type?: string
}

const isBlob = (s: ImageSource): s is Blob => typeof Blob !== 'undefined' && s instanceof Blob

/** Tải ảnh thành HTMLImageElement (đã decode). Blob được đổi sang object URL rồi thu hồi sau khi tải. */
export function loadImage(src: ImageSource, crossOrigin?: '' | 'anonymous' | 'use-credentials'): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = isBlob(src) ? URL.createObjectURL(src) : src
    if (crossOrigin !== undefined) img.crossOrigin = crossOrigin
    img.decoding = 'async'
    img.onload = () => {
      if (isBlob(src)) URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      if (isBlob(src)) URL.revokeObjectURL(url)
      reject(new Error('Không tải được ảnh'))
    }
    img.src = url
  })
}

export async function readImageInfo(src: ImageSource): Promise<ImageInfo> {
  const img = await loadImage(src)
  return { width: img.naturalWidth, height: img.naturalHeight, size: isBlob(src) ? src.size : undefined, type: isBlob(src) ? src.type : undefined }
}

export interface OutputOptions {
  /** Định dạng ra, mặc định image/webp (trình duyệt không hỗ trợ thì tự về image/png) */
  type?: 'image/webp' | 'image/jpeg' | 'image/png'
  /** 0 – 1, cho webp / jpeg. Mặc định 0,82 */
  quality?: number
  /** Giới hạn chiều rộng / cao đầu ra (giữ tỷ lệ) */
  maxWidth?: number
  maxHeight?: number
  /** Nền cho định dạng không có kênh alpha (jpeg). Mặc định trắng */
  background?: string
}

export interface ImageResult {
  blob: Blob
  width: number
  height: number
  type: string
  /** object URL để xem trước — nhớ URL.revokeObjectURL khi không dùng */
  url: string
}

const fitWithin = (w: number, h: number, maxW = Infinity, maxH = Infinity) => {
  const k = Math.min(1, maxW / w, maxH / h)
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)), k }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Không xuất được ảnh'))), type, quality))
}

async function finish(canvas: HTMLCanvasElement, o: OutputOptions): Promise<ImageResult> {
  const type = o.type ?? 'image/webp'
  const blob = await canvasToBlob(canvas, type, o.quality ?? 0.82)
  return { blob, width: canvas.width, height: canvas.height, type: blob.type || type, url: URL.createObjectURL(blob) }
}

/**
 * Nén / thu nhỏ ảnh trước khi tải lên.
 *   const { blob } = await compressImage(file, { maxWidth: 1920, type: 'image/jpeg', quality: 0.8 })
 * Nếu ảnh gốc đã nhỏ hơn bản nén (ảnh PNG đơn sắc…) thì trả lại bản gốc khi `keepSmaller` = true (mặc định).
 */
export async function compressImage(src: ImageSource, o: OutputOptions & { keepSmaller?: boolean } = {}): Promise<ImageResult> {
  const img = await loadImage(src)
  const { w, h } = fitWithin(img.naturalWidth, img.naturalHeight, o.maxWidth ?? 1920, o.maxHeight ?? 1920)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  if ((o.type ?? 'image/webp') === 'image/jpeg') {
    ctx.fillStyle = o.background ?? '#fff'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  const out = await finish(canvas, o)
  if ((o.keepSmaller ?? true) && isBlob(src) && src.size <= out.blob.size && w === img.naturalWidth) {
    URL.revokeObjectURL(out.url)
    return { blob: src, width: w, height: h, type: src.type, url: URL.createObjectURL(src) }
  }
  return out
}

/** Phép biến đổi của trình cắt ảnh, tính theo khung cắt (đơn vị px màn hình). */
export interface CropTransform {
  /** Kích thước khung cắt trên màn hình */
  frameWidth: number
  frameHeight: number
  /** Dịch tâm ảnh so với tâm khung */
  x: number
  y: number
  /** px màn hình trên mỗi px ảnh gốc */
  scale: number
  /** độ, chiều kim đồng hồ */
  rotation: number
  flipX?: boolean
  flipY?: boolean
}

/** Vẽ phần ảnh nằm trong khung cắt ra canvas ở độ phân giải gốc (hoặc giới hạn bởi maxWidth / maxHeight). */
export function renderCrop(img: HTMLImageElement | HTMLCanvasElement | ImageBitmap, t: CropTransform, o: OutputOptions & { circle?: boolean } = {}): HTMLCanvasElement {
  const nw = 'naturalWidth' in img ? img.naturalWidth : img.width
  const nh = 'naturalHeight' in img ? img.naturalHeight : img.height
  const p = 1 / t.scale // px gốc trên mỗi px màn hình
  const { w, h, k } = fitWithin(t.frameWidth * p, t.frameHeight * p, o.maxWidth, o.maxHeight)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const opaque = (o.type ?? 'image/webp') === 'image/jpeg'
  if (opaque) {
    ctx.fillStyle = o.background ?? '#fff'
    ctx.fillRect(0, 0, w, h)
  }
  if (o.circle && !opaque) {
    ctx.beginPath()
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
    ctx.clip()
  }
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(w / 2, h / 2)
  ctx.scale(p * k, p * k)
  ctx.translate(t.x, t.y)
  ctx.rotate((t.rotation * Math.PI) / 180)
  ctx.scale((t.flipX ? -1 : 1) * t.scale, (t.flipY ? -1 : 1) * t.scale)
  ctx.drawImage(img as CanvasImageSource, -nw / 2, -nh / 2)
  return canvas
}

export async function cropImage(src: ImageSource | HTMLImageElement, t: CropTransform, o: OutputOptions & { circle?: boolean } = {}): Promise<ImageResult> {
  const img = src instanceof HTMLImageElement ? src : await loadImage(src)
  return finish(renderCrop(img, t, o), o)
}

/** Tỷ lệ nhỏ nhất để ảnh (đã xoay) phủ kín khung */
export function coverScale(nw: number, nh: number, fw: number, fh: number, rotation: number) {
  const r = (rotation * Math.PI) / 180
  const c = Math.abs(Math.cos(r))
  const s = Math.abs(Math.sin(r))
  return Math.max((fw * c + fh * s) / nw, (fw * s + fh * c) / nh)
}

/** Giới hạn độ dịch để khung luôn nằm trong ảnh */
export function clampOffset(x: number, y: number, nw: number, nh: number, fw: number, fh: number, scale: number, rotation: number) {
  const r = (rotation * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  // đổi sang hệ toạ độ của ảnh
  let u = x * c + y * s
  let v = -x * s + y * c
  const mu = Math.max(0, (nw * scale - (fw * Math.abs(c) + fh * Math.abs(s))) / 2)
  const mv = Math.max(0, (nh * scale - (fw * Math.abs(s) + fh * Math.abs(c))) / 2)
  u = Math.max(-mu, Math.min(mu, u))
  v = Math.max(-mv, Math.min(mv, v))
  return { x: u * c - v * s, y: u * s + v * c }
}
