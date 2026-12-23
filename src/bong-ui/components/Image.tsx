import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ImgHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import { BongImageViewer, type ViewerImage } from './ImageViewer'

type Radius = 'none' | 'small' | 'medium' | 'large' | 'circular'
const RADIUS: Record<Radius, string> = { none: 'rounded-none', small: 'rounded-sm', medium: 'rounded-md', large: 'rounded-lg', circular: 'rounded-full' }

export interface ImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'placeholder' | 'src' | 'alt' | 'width' | 'height'> {
  /** Chưa có URL (đang lấy từ API) → giữ khung chờ */
  src: string | null | undefined
  /** Bắt buộc. Ảnh trang trí thuần tuý: alt="" */
  alt: string
  width?: number | string
  height?: number | string
  /** Tỷ lệ khung (16/9, '4/3', 1). Giữ chỗ trước khi ảnh tải xong → trang không bị nhảy */
  ratio?: number | string
  fit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'
  /** object-position, vd 'top', '50% 20%' */
  position?: string
  radius?: Radius
  bordered?: boolean
  shadow?: boolean
  /** Trong lúc tải: khung xám nhấp nháy, ảnh mờ (blurSrc), hoặc không gì */
  placeholder?: 'skeleton' | 'blur' | 'none'
  /** Ảnh rất nhỏ / data URL dùng làm nền mờ khi placeholder="blur" */
  blurSrc?: string
  /** Khi ảnh lỗi: URL ảnh thay thế, hoặc nội dung tuỳ ý. Mặc định: icon + nút thử lại */
  fallback?: string | ReactNode
  /** Bấm để xem phóng to. true, hoặc { src } để mở ảnh độ phân giải cao */
  preview?: boolean | { src?: string; fileName?: string }
  caption?: ReactNode
  /** Tải khi sắp cuộn tới. Mặc định true */
  lazy?: boolean
  className?: string
  imgClassName?: string
  style?: CSSProperties
}

// ─────────── Nhóm ảnh: các ảnh có preview trong cùng nhóm xem chung một trình xem, chuyển qua lại được
interface GroupItem { el: HTMLElement; image: ViewerImage }
interface GroupCtx { register: (id: string, item: GroupItem) => () => void; open: (id: string) => void }
const ImageGroupContext = createContext<GroupCtx | null>(null)

export interface ImageGroupProps {
  children: ReactNode
  /** Truyền xuống BongImageViewer */
  download?: boolean
  thumbnails?: boolean
}

/** Bọc nhiều BongImage có preview: mở một ảnh là xem được cả nhóm (← → chuyển ảnh), theo thứ tự trên trang. */
export function BongImageGroup({ children, download, thumbnails }: ImageGroupProps) {
  const items = useRef(new Map<string, GroupItem>())
  const [state, setState] = useState<{ list: ViewerImage[]; index: number | null }>({ list: [], index: null })
  const ctx = useRef<GroupCtx>({
    register: (id, item) => {
      items.current.set(id, item)
      return () => items.current.delete(id)
    },
    open: (id) => {
      const entries = [...items.current.entries()].sort(([, a], [, b]) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      setState({ list: entries.map(([, v]) => v.image), index: entries.findIndex(([k]) => k === id) })
    },
  })
  return (
    <ImageGroupContext.Provider value={ctx.current}>
      {children}
      <BongImageViewer images={state.list} index={state.index} onIndexChange={(i) => setState((s) => ({ ...s, index: i }))} download={download} thumbnails={thumbnails} />
    </ImageGroupContext.Provider>
  )
}

/**
 * Ảnh có giữ chỗ theo tỷ lệ, tải lười, khung chờ, xử lý ảnh lỗi (thử lại / ảnh thay thế), chú thích và xem phóng to.
 */
export function BongImage({
  src, alt, width, height, ratio, fit = 'cover', position, radius = 'medium', bordered, shadow, placeholder = 'skeleton', blurSrc,
  fallback, preview, caption, lazy = true, className, imgClassName, style, onLoad, onError, ...rest
}: ImageProps) {
  const t = useT()
  const id = useId()
  const group = useContext(ImageGroupContext)
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [useFallbackSrc, setUseFallbackSrc] = useState(false)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLButtonElement & HTMLSpanElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    setStatus('loading')
    setUseFallbackSrc(false)
    setAttempt(0)
  }, [src])
  // ảnh đã có trong cache → onLoad có thể bắn trước khi React gắn handler
  useEffect(() => {
    const el = imgRef.current
    if (el?.complete && el.naturalWidth > 0) setStatus('loaded')
  }, [src, attempt, useFallbackSrc])

  const previewImage: ViewerImage = {
    src: typeof preview === 'object' && preview.src ? preview.src : src ?? '',
    alt,
    thumb: src ?? undefined,
    caption,
    fileName: typeof preview === 'object' ? preview.fileName : undefined,
  }
  useEffect(() => {
    if (!preview || !group || !box.current) return
    return group.register(id, { el: box.current, image: previewImage })
  })

  const shownSrc = (useFallbackSrc && typeof fallback === 'string' ? fallback : src) ?? ''
  const retrySrc = attempt ? `${shownSrc}${shownSrc.includes('?') ? '&' : '?'}_r=${attempt}` : shownSrc
  const canPreview = !!preview && status === 'loaded'
  const ar = typeof ratio === 'number' ? String(ratio) : ratio
  const frameStyle: CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    aspectRatio: ar,
    ...(placeholder === 'blur' && blurSrc && status !== 'loaded' ? { backgroundImage: `url("${blurSrc}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : null),
    ...style,
  }

  const inner = (
    <>
      {status === 'loading' && placeholder === 'skeleton' && (
        <span aria-hidden className="absolute inset-0 animate-skeleton-wave bg-[linear-gradient(90deg,var(--bong-bg-4)_0%,var(--bong-skeleton-shine)_50%,var(--bong-bg-4)_100%)] bg-size-[300%_100%]" />
      )}
      {placeholder === 'blur' && blurSrc && status !== 'loaded' && <span aria-hidden className="absolute inset-0 backdrop-blur-lg" />}
      {status === 'error' && !(typeof fallback === 'string' && !useFallbackSrc) ? (
        fallback && typeof fallback !== 'string' ? (
          <span className="absolute inset-0 grid place-items-center">{fallback}</span>
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-surface-3 p-2 text-center text-fg-3">
            <span role="img" aria-label={alt ? `${alt} — ${t('imageError')}` : t('imageError')} className="flex flex-col items-center gap-1.5">
              <BongIcon name="image-off" size={28} />
              <span aria-hidden className="text-200 leading-tight">{t('imageError')}</span>
            </span>
            {!preview && (
              <button
                type="button"
                className="cursor-pointer rounded border-0 bg-transparent px-1.5 font-sans text-200 font-semibold text-brand-fg underline-offset-2 outline-none hover:underline focus-visible:ring-fluent"
                onClick={(e) => {
                  e.stopPropagation()
                  setStatus('loading')
                  setAttempt((a) => a + 1)
                }}
              >
                {t('retry')}
              </button>
            )}
          </span>
        )
      ) : !shownSrc ? null : (
        <img
          ref={imgRef}
          key={retrySrc}
          src={retrySrc}
          alt={alt}
          loading={lazy ? 'lazy' : undefined}
          decoding="async"
          draggable={false}
          {...rest}
          onLoad={(e) => {
            setStatus('loaded')
            onLoad?.(e)
          }}
          onError={(e) => {
            if (typeof fallback === 'string' && !useFallbackSrc) {
              setUseFallbackSrc(true)
              return
            }
            setStatus('error')
            onError?.(e)
          }}
          style={{ objectFit: fit, objectPosition: position }}
          className={cn('block size-full transition-opacity duration-200', status === 'loaded' ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
      {canPreview && (
        <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover/img:bg-black/30 group-hover/img:opacity-100 group-focus-visible/img:opacity-100">
          <BongIcon name="zoom-in" size={24} />
        </span>
      )}
    </>
  )

  const frameCls = cn(
    'group/img relative block overflow-hidden bg-surface-3',
    !ar && !height && 'min-h-12',
    RADIUS[radius],
    bordered && 'border border-stroke-2',
    shadow && 'shadow-4',
  )
  const frame = preview ? (
    <button
      ref={box}
      type="button"
      aria-label={t('openImage', alt || caption?.toString() || '')}
      aria-haspopup="dialog"
      disabled={!canPreview && status !== 'error'}
      onClick={() => (group ? group.open(id) : setOpen(true))}
      style={frameStyle}
      className={cn(frameCls, 'w-full cursor-zoom-in border-0 p-0 text-start outline-none focus-visible:ring-fluent disabled:cursor-default', bordered && 'border', !caption && className)}
    >
      {inner}
    </button>
  ) : (
    <span ref={box} style={frameStyle} className={cn(frameCls, !caption && className)}>
      {inner}
    </span>
  )

  return (
    <>
      {caption ? (
        <figure className={cn('m-0 flex flex-col gap-1.5', className)} style={{ width: frameStyle.width }}>
          {frame}
          <figcaption className="text-200 text-fg-3">{caption}</figcaption>
        </figure>
      ) : (
        frame
      )}
      {preview && !group && <BongImageViewer images={[previewImage]} index={open ? 0 : null} onIndexChange={(i) => setOpen(i !== null)} />}
    </>
  )
}

// ─────────── Lưới ảnh
export interface GalleryImage extends ViewerImage {}

export interface ImageGalleryProps {
  images: GalleryImage[]
  /** Số cột (mặc định 3). Dưới 480 px tự còn 2 cột */
  columns?: number
  /** Tỷ lệ mỗi ô. Mặc định 4/3 */
  ratio?: number | string
  /** grid: các ô bằng nhau · featured: ảnh đầu to gấp đôi */
  layout?: 'grid' | 'featured'
  /** Hiện tối đa n ô, ô cuối ghi “+k” */
  max?: number
  gap?: 'small' | 'medium' | 'large'
  radius?: Radius
  download?: boolean
  className?: string
}

/** Lưới ảnh bấm để xem phóng to, có “+n ảnh” khi nhiều. Dùng cho album, ảnh sản phẩm, ảnh đính kèm… */
export function BongImageGallery({ images, columns = 3, ratio = 4 / 3, layout = 'grid', max, gap = 'small', radius = 'medium', download, className }: ImageGalleryProps) {
  const t = useT()
  const [index, setIndex] = useState<number | null>(null)
  const limit = max && images.length > max ? max : images.length
  const rest = images.length - limit
  const shown = images.slice(0, limit)
  return (
    <>
      <ul
        role="list"
        className={cn('m-0 grid list-none p-0 max-[480px]:grid-cols-2!', { small: 'gap-1', medium: 'gap-2', large: 'gap-3' }[gap], className)}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {shown.map((im, i) => {
          const featured = layout === 'featured' && i === 0 && columns > 1
          const more = rest > 0 && i === limit - 1
          return (
            <li key={i} className={cn('relative', featured && 'col-span-2 row-span-2')}>
              <button
                type="button"
                aria-label={more ? t('moreImages', rest + 1) : t('openImage', im.alt)}
                aria-haspopup="dialog"
                onClick={() => setIndex(i)}
                className={cn('group/img relative block size-full cursor-zoom-in overflow-hidden border-0 bg-surface-3 p-0 outline-none focus-visible:ring-fluent', RADIUS[radius])}
                style={{ aspectRatio: featured ? undefined : typeof ratio === 'number' ? String(ratio) : ratio }}
              >
                <img src={im.thumb ?? im.src} alt="" loading="lazy" decoding="async" draggable={false} className="block size-full object-cover transition-transform duration-300 group-hover/img:scale-[1.04]" />
                {more ? (
                  <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/55 text-600 font-semibold text-white">+{rest + 1}</span>
                ) : (
                  <span aria-hidden className="absolute inset-0 bg-black/0 transition group-hover/img:bg-black/15" />
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <BongImageViewer images={images} index={index} onIndexChange={setIndex} download={download} />
    </>
  )
}
