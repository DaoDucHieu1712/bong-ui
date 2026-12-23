import { useImperativeHandle, useMemo, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { encodeQr, qrPath, type QrEcc } from '../core/qr'
import { useT } from '../provider/BongProvider'

export interface QRCodeHandle {
  /** Tải PNG (độ phân giải gấp `scale` lần kích thước hiển thị) */
  downloadPng(fileName?: string, scale?: number): Promise<void>
  /** Chuỗi SVG hoàn chỉnh */
  toSvg(): string
}

export interface QRCodeProps {
  value: string
  /** Kích thước (px). Mặc định 160 */
  size?: number
  /** Mức sửa lỗi. Mặc định M; tự lên H khi có logo */
  ecc?: QrEcc
  /** Lề trắng tính theo ô (chuẩn là 4). Mặc định 2 */
  margin?: number
  /** Màu ô tối / nền. Mặc định đen / trắng (giữ tương phản để máy quét đọc được, kể cả ở theme tối) */
  color?: string
  background?: string
  /** Ảnh logo giữa mã (≤ 22% cạnh để vẫn quét được) */
  logo?: string
  /** Mô tả cho trình đọc màn hình. Mặc định: “Mã QR: <value>” */
  label?: string
  className?: string
  ref?: Ref<QRCodeHandle>
}

/** Mã QR dạng SVG (không thư viện ngoài): liên kết, thông tin chuyển khoản, Wi-Fi, vé… */
export function BongQRCode({ value, size = 160, ecc, margin = 2, color = '#000000', background = '#ffffff', logo, label, className, ref }: QRCodeProps) {
  const t = useT()
  const q = useMemo(() => encodeQr(value, { ecc: ecc ?? (logo ? 'H' : 'M') }), [value, ecc, logo])
  const n = q.size + margin * 2
  const d = useMemo(() => qrPath(q, margin), [q, margin])
  const logoN = n * 0.22
  const svg = () =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${background}"/><path d="${d}" fill="${color}"/>${
      logo ? `<rect x="${(n - logoN) / 2 - 0.6}" y="${(n - logoN) / 2 - 0.6}" width="${logoN + 1.2}" height="${logoN + 1.2}" rx="1" fill="${background}"/><image href="${logo}" x="${(n - logoN) / 2}" y="${(n - logoN) / 2}" width="${logoN}" height="${logoN}"/>` : ''
    }</svg>`

  useImperativeHandle(ref, () => ({
    toSvg: svg,
    downloadPng: async (fileName = 'qr-code.png', scale = 4) => {
      const img = new Image()
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg())
      await img.decode()
      const c = document.createElement('canvas')
      c.width = c.height = size * scale
      const ctx = c.getContext('2d')!
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, c.width, c.height)
      const a = Object.assign(document.createElement('a'), { href: c.toDataURL('image/png'), download: fileName })
      a.click()
    },
  }))

  return (
    <svg
      role="img"
      aria-label={label ?? `${t('qrCode')}: ${value}`}
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={cn('block rounded-sm', className)}
    >
      <rect width={n} height={n} fill={background} />
      <path d={d} fill={color} />
      {logo && (
        <>
          <rect x={(n - logoN) / 2 - 0.6} y={(n - logoN) / 2 - 0.6} width={logoN + 1.2} height={logoN + 1.2} rx={1} fill={background} />
          <image href={logo} x={(n - logoN) / 2} y={(n - logoN) / 2} width={logoN} height={logoN} />
        </>
      )}
    </svg>
  )
}
