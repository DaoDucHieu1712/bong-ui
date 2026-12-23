import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import type { IconName } from './icons'

/** [vĩ độ, kinh độ] */
export type LatLng = [number, number]
export type MapColor = 'brand' | 'danger' | 'warning' | 'success' | 'severe' | 'neutral' | (string & {})

export interface MapMarker {
  id: string | number
  position: LatLng
  /** Tên điểm — hiện khi rê chuột và đọc cho trình đọc màn hình */
  label: string
  color?: MapColor
  icon?: IconName
  /** Chữ / số ngắn trong ghim (thay icon) */
  text?: string
  /** Nội dung popup khi chọn điểm */
  content?: ReactNode
}

export type MapShape =
  | { type: 'circle'; center: LatLng; /** mét */ radius: number; color?: MapColor; fillOpacity?: number; label?: string }
  | { type: 'polygon'; points: LatLng[]; color?: MapColor; fillOpacity?: number; label?: string }
  | { type: 'polyline'; points: LatLng[]; color?: MapColor; width?: number; dashed?: boolean; label?: string }

export interface MapView { center: LatLng; zoom: number }

export interface MapHandle {
  flyTo(center: LatLng, zoom?: number): void
  fitBounds(points: LatLng[], padding?: number): void
  getView(): MapView
}

export interface MapProps {
  /** Nhãn của vùng bản đồ cho trình đọc màn hình */
  label?: string
  /** Điều khiển: center + zoom + onViewChange. Không truyền = tự quản lý từ defaultCenter / defaultZoom */
  center?: LatLng
  zoom?: number
  defaultCenter?: LatLng
  defaultZoom?: number
  onViewChange?: (view: MapView) => void
  minZoom?: number
  maxZoom?: number
  markers?: MapMarker[]
  shapes?: MapShape[]
  /** Điểm đang chọn (mở popup). Không truyền = tự quản lý */
  selectedId?: MapMarker['id'] | null
  onSelect?: (id: MapMarker['id'] | null) => void
  /** Gom các điểm gần nhau thành cụm có số đếm */
  cluster?: boolean
  /** Khi mở, tự phóng vừa tất cả điểm (bỏ qua defaultCenter / defaultZoom) */
  fitMarkers?: boolean
  height?: number | string
  /** Mẫu URL tile, {z} {x} {y} và {s} (subdomain). Mặc định OpenStreetMap */
  tileUrl?: string
  subdomains?: string[]
  attribution?: ReactNode
  /** Theme tối: đảo màu tile cho dịu mắt. Mặc định true */
  darkTiles?: boolean
  /** Cuộn chuột để phóng: luôn, chỉ khi giữ Ctrl, hoặc tắt. Mặc định true */
  scrollZoom?: boolean | 'ctrl'
  /** Nút phóng to / thu nhỏ, vị trí của tôi, về ban đầu */
  controls?: { zoom?: boolean; locate?: boolean; reset?: boolean }
  onMapClick?: (position: LatLng) => void
  /** Lớp phủ tuỳ ý (chú giải…) ở góc trên trái */
  children?: ReactNode
  className?: string
  ref?: Ref<MapHandle>
}

const TILE = 256
const OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const COLORS: Record<string, string> = {
  brand: 'var(--bong-brand)',
  danger: 'var(--bong-danger)',
  warning: 'var(--bong-warning)',
  severe: 'var(--bong-severe)',
  success: 'var(--bong-success)',
  neutral: 'var(--bong-fg-3)',
}
const colorOf = (c?: MapColor) => (c ? COLORS[c] ?? c : COLORS.brand)

// ─────────── Phép chiếu Web Mercator
const clampLat = (lat: number) => Math.max(-85.05112878, Math.min(85.05112878, lat))
export function latLngToWorld([lat, lng]: LatLng, zoom: number) {
  const ws = TILE * 2 ** zoom
  const s = Math.sin((clampLat(lat) * Math.PI) / 180)
  return { x: ((lng + 180) / 360) * ws, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * ws }
}
export function worldToLatLng(x: number, y: number, zoom: number): LatLng {
  const ws = TILE * 2 ** zoom
  const lng = (x / ws) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / ws
  return [(180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lng]
}
const metersPerPx = (lat: number, zoom: number) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom

/** Zoom lớn nhất để các điểm vừa khung w×h */
export function zoomToFit(points: LatLng[], w: number, h: number, padding = 48, maxZoom = 16): MapView {
  if (!points.length) return { center: [0, 0], zoom: 2 }
  const ps = points.map((p) => latLngToWorld(p, 0))
  const xs = ps.map((p) => p.x)
  const ys = ps.map((p) => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const zx = Math.log2(Math.max(1, w - padding * 2) / Math.max(1e-9, x1 - x0))
  const zy = Math.log2(Math.max(1, h - padding * 2) / Math.max(1e-9, y1 - y0))
  const zoom = Math.min(maxZoom, zx, zy)
  return { center: worldToLatLng((x0 + x1) / 2, (y0 + y1) / 2, 0), zoom: Math.max(1, Math.floor(zoom * 4) / 4) }
}

function Pin({ color, icon, text, selected }: { color: string; icon?: IconName; text?: string; selected?: boolean }) {
  return (
    <span className={cn('relative block transition-transform duration-150', selected ? 'scale-125' : 'group-hover/pin:scale-110')} style={{ width: 28, height: 36 }}>
      <svg viewBox="0 0 28 36" width="28" height="36" className="absolute inset-0 drop-shadow-[0_2px_2px_rgb(0_0_0/0.35)]" aria-hidden>
        <path d="M14 35s-12-11.2-12-21a12 12 0 0 1 24 0c0 9.8-12 21-12 21z" fill={color} stroke="white" strokeWidth="2" />
      </svg>
      <span className="absolute top-[5px] left-1/2 grid size-[18px] -translate-x-1/2 place-items-center rounded-full bg-white text-[10px] leading-none font-bold" style={{ color: text ? '#242424' : color }}>
        {text ?? (icon ? <BongIcon name={icon} size={12} strokeWidth={2.2} /> : <span className="size-2 rounded-full" style={{ background: color }} />)}
      </span>
    </span>
  )
}

/**
 * Bản đồ tile (OpenStreetMap hoặc nguồn tile tuỳ chọn) không cần thư viện ngoài:
 * kéo / cuộn / chụm để phóng, ghim có popup, gom cụm, vẽ vòng tròn – vùng – tuyến, vị trí của tôi.
 * Bàn phím: mũi tên di chuyển, + − phóng, Tab qua các ghim, Enter mở popup, Esc đóng.
 */
export function BongMap({
  label, center: centerProp, zoom: zoomProp, defaultCenter = [21.0285, 105.8542], defaultZoom = 12, onViewChange, minZoom = 2, maxZoom = 18,
  markers = [], shapes = [], selectedId: selectedProp, onSelect, cluster, fitMarkers, height = 400, tileUrl = OSM, subdomains = ['a', 'b', 'c'],
  attribution, darkTiles = true, scrollZoom = true, controls = { zoom: true, locate: false, reset: true }, onMapClick, children, className, ref,
}: MapProps) {
  const t = useT()
  const helpId = useId()
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [innerView, setInnerView] = useState<MapView>({ center: defaultCenter, zoom: defaultZoom })
  const view: MapView = { center: centerProp ?? innerView.center, zoom: zoomProp ?? innerView.zoom }
  const viewRef = useRef(view)
  viewRef.current = view
  const [innerSel, setInnerSel] = useState<MapMarker['id'] | null>(null)
  const selected = selectedProp !== undefined ? selectedProp : innerSel
  const [me, setMe] = useState<{ pos: LatLng; acc: number } | null>(null)
  const [locErr, setLocErr] = useState(false)
  const [dragging, setDragging] = useState(false)
  const initial = useRef<MapView | null>(null)
  const anim = useRef<number>(0)

  const clampZoom = (z: number) => Math.max(minZoom, Math.min(maxZoom, z))
  const setView = useCallback((v: MapView) => {
    const next = { center: [clampLat(v.center[0]), ((((v.center[1] + 180) % 360) + 360) % 360) - 180] as LatLng, zoom: Math.max(minZoom, Math.min(maxZoom, v.zoom)) }
    setInnerView(next)
    onViewChange?.(next)
  }, [minZoom, maxZoom, onViewChange])
  const select = (id: MapMarker['id'] | null) => {
    setInnerSel(id)
    onSelect?.(id)
  }

  const flyTo = useCallback((target: LatLng, z = viewRef.current.zoom, ms = 300) => {
    cancelAnimationFrame(anim.current)
    const from = viewRef.current
    const a = latLngToWorld(from.center, from.zoom)
    const t0 = performance.now()
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = (now: number) => {
      const k = reduce ? 1 : Math.min(1, (now - t0) / ms)
      const e = 1 - (1 - k) ** 3
      const zoom = from.zoom + (z - from.zoom) * e
      // nội suy theo toạ độ thế giới ở zoom đích cho đường bay thẳng
      const pa = latLngToWorld(from.center, zoom)
      const pb = latLngToWorld(target, zoom)
      void a
      setView({ center: worldToLatLng(pa.x + (pb.x - pa.x) * e, pa.y + (pb.y - pa.y) * e, zoom), zoom })
      if (k < 1) anim.current = requestAnimationFrame(step)
    }
    anim.current = requestAnimationFrame(step)
  }, [setView])
  useEffect(() => () => cancelAnimationFrame(anim.current), [])

  const fitBounds = useCallback((points: LatLng[], padding = 48) => {
    if (!points.length || !box.current) return
    const v = zoomToFit(points, box.current.clientWidth, box.current.clientHeight, padding, Math.min(maxZoom, 16))
    setView(v)
  }, [setView, maxZoom])

  useImperativeHandle(ref, () => ({ flyTo: (c, z) => flyTo(c, z), fitBounds, getView: () => viewRef.current }), [flyTo, fitBounds])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    if (fitMarkers && markers.length && centerProp === undefined) {
      const v = zoomToFit(markers.map((m) => m.position), el.clientWidth, el.clientHeight, 56, Math.min(maxZoom, 15))
      setInnerView(v)
      initial.current = v
    } else initial.current = { center: defaultCenter, zoom: defaultZoom }
    return () => ro.disconnect()
  }, [])

  // ─────────── Toạ độ
  const { w, h } = size
  const cPx = latLngToWorld(view.center, view.zoom)
  const toScreen = (p: LatLng) => {
    const q = latLngToWorld(p, view.zoom)
    // chọn bản sao gần nhất theo chiều ngang (bản đồ lặp vô hạn)
    const ws = TILE * 2 ** view.zoom
    let dx = q.x - cPx.x
    dx -= Math.round(dx / ws) * ws
    return { x: dx + w / 2, y: q.y - cPx.y + h / 2 }
  }
  const toLatLng = (sx: number, sy: number) => worldToLatLng(cPx.x + sx - w / 2, cPx.y + sy - h / 2, view.zoom)

  // ─────────── Tile
  const tiles = useMemo(() => {
    if (!w || !h) return []
    const out: { key: string; url: string; x: number; y: number; size: number; level: number }[] = []
    const levels = [Math.round(view.zoom) - 1, Math.round(view.zoom)].map((z) => Math.max(0, Math.min(19, z)))
    for (const tz of new Set(levels)) {
      const scale = 2 ** (view.zoom - tz)
      const ct = latLngToWorld(view.center, tz)
      const sz = TILE * scale
      const n = 2 ** tz
      const left = ct.x - w / 2 / scale
      const top = ct.y - h / 2 / scale
      const x0 = Math.floor(left / TILE)
      const x1 = Math.floor((left + w / scale) / TILE)
      const y0 = Math.max(0, Math.floor(top / TILE))
      const y1 = Math.min(n - 1, Math.floor((top + h / scale) / TILE))
      for (let tx = x0; tx <= x1; tx++)
        for (let ty = y0; ty <= y1; ty++) {
          const wx = ((tx % n) + n) % n
          const url = tileUrl.replace('{z}', String(tz)).replace('{x}', String(wx)).replace('{y}', String(ty)).replace('{s}', subdomains[(wx + ty) % subdomains.length] ?? '')
          out.push({ key: `${tz}/${tx}/${ty}`, url, x: (tx * TILE - ct.x) * scale + w / 2, y: (ty * TILE - ct.y) * scale + h / 2, size: sz, level: tz })
        }
    }
    return out
  }, [w, h, view.center[0], view.center[1], view.zoom, tileUrl])

  // ─────────── Ghim (+ gom cụm)
  type Item = { kind: 'marker'; m: MapMarker; x: number; y: number } | { kind: 'cluster'; items: MapMarker[]; x: number; y: number }
  const items: Item[] = useMemo(() => {
    if (!w) return []
    const pts = markers.map((m) => ({ m, ...toScreen(m.position) })).filter((p) => p.m.id === selected || (p.x > -60 && p.x < w + 60 && p.y > -60 && p.y < h + 80))
    if (!cluster) return pts.map((p) => ({ kind: 'marker' as const, ...p }))
    const R = 44
    const used = new Set<number>()
    const out: Item[] = []
    pts.forEach((p, i) => {
      if (used.has(i)) return
      if (p.m.id === selected) return void (used.add(i), out.push({ kind: 'marker', ...p }))
      const group = [i]
      pts.forEach((q, j) => {
        if (j <= i || used.has(j) || q.m.id === selected) return
        if (Math.hypot(p.x - q.x, p.y - q.y) < R) group.push(j)
      })
      group.forEach((g) => used.add(g))
      if (group.length === 1) out.push({ kind: 'marker', ...p })
      else out.push({ kind: 'cluster', items: group.map((g) => pts[g].m), x: group.reduce((s, g) => s + pts[g].x, 0) / group.length, y: group.reduce((s, g) => s + pts[g].y, 0) / group.length })
    })
    return out
  }, [markers, cluster, w, h, view.center[0], view.center[1], view.zoom, selected])

  const sel = markers.find((m) => m.id === selected)
  const selPt = sel ? toScreen(sel.position) : null
  const popupRef = useRef<HTMLDivElement>(null)
  const [popupH, setPopupH] = useState(160)
  useLayoutEffect(() => {
    if (popupRef.current) setPopupH(popupRef.current.offsetHeight)
  }, [selected])
  const below = !!selPt && selPt.y - 50 - popupH < 8
  const popupLeft = selPt ? Math.max(140, Math.min(selPt.x, w - 140)) : 0

  // ─────────── Kéo / chụm / cuộn
  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const g = useRef<{ x: number; y: number; c: { x: number; y: number }; z: number; dist?: number; mid?: { x: number; y: number }; moved: boolean } | null>(null)
  const local = (cx: number, cy: number) => {
    const r = box.current!.getBoundingClientRect()
    return { x: cx - r.left, y: cy - r.top }
  }
  /** Phóng quanh điểm màn hình (sx, sy) để điểm đó đứng yên */
  const zoomAround = (z: number, sx = w / 2, sy = h / 2, base = viewRef.current) => {
    const nz = clampZoom(z)
    const b = latLngToWorld(base.center, base.zoom)
    const p = worldToLatLng(b.x + sx - w / 2, b.y + sy - h / 2, base.zoom)
    const q = latLngToWorld(p, nz)
    setView({ center: worldToLatLng(q.x - (sx - w / 2), q.y - (sy - h / 2), nz), zoom: nz })
  }
  useEffect(() => {
    const el = box.current
    if (!el || !scrollZoom) return
    const onWheel = (e: WheelEvent) => {
      if (scrollZoom === 'ctrl' && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      cancelAnimationFrame(anim.current)
      const r = el.getBoundingClientRect()
      const v = viewRef.current
      zoomAround(v.zoom - e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0022), e.clientX - r.left, e.clientY - r.top, v)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  const zoomBtn = (d: number) => flyTo(viewRef.current.center, clampZoom(Math.round(viewRef.current.zoom) + d), 220)
  const locate = () => {
    if (!navigator.geolocation) return setLocErr(true)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos: LatLng = [p.coords.latitude, p.coords.longitude]
        setMe({ pos, acc: p.coords.accuracy })
        setLocErr(false)
        flyTo(pos, Math.max(viewRef.current.zoom, 15))
      },
      () => setLocErr(true),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  // chọn ghim ngoài khung → đưa vào giữa
  useEffect(() => {
    if (!sel || !w) return
    const p = toScreen(sel.position)
    if (p.x < 40 || p.x > w - 40 || p.y < 160 || p.y > h - 24) flyTo(sel.position)
  }, [selected])

  const darkAttr = darkTiles ? { 'data-bong-map-tiles': '' } : {}
  const ctl = 'grid size-8 cursor-pointer place-items-center border-0 bg-surface text-fg-2 outline-none hover:bg-hover hover:text-fg active:bg-pressed focus-visible:z-10 focus-visible:ring-fluent disabled:cursor-not-allowed disabled:text-fg-disabled'
  const mpp = metersPerPx(view.center[0], view.zoom)

  return (
    <div
      role="region"
      aria-roledescription={t('mapRole')}
      aria-label={label ?? t('map')}
      className={cn('relative isolate overflow-hidden rounded-md border border-stroke-2 bg-surface-3', className)}
      style={{ height }}
    >
      <div
        ref={box}
        tabIndex={0}
        aria-describedby={helpId}
        className={cn('absolute inset-0 touch-none outline-none select-none focus-visible:ring-fluent focus-visible:ring-inset', dragging ? 'cursor-grabbing' : 'cursor-grab')}
        style={{ backgroundImage: 'linear-gradient(var(--bong-stroke-3) 1px, transparent 1px), linear-gradient(90deg, var(--bong-stroke-3) 1px, transparent 1px)', backgroundSize: `${TILE * 2 ** (view.zoom - Math.round(view.zoom))}px ${TILE * 2 ** (view.zoom - Math.round(view.zoom))}px`, backgroundPosition: `${(w / 2 - cPx.x) % TILE}px ${(h / 2 - cPx.y) % TILE}px` }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          const step = e.shiftKey ? 240 : 80
          const pan = (dx: number, dy: number) => {
            const c = latLngToWorld(view.center, view.zoom)
            setView({ center: worldToLatLng(c.x + dx, c.y + dy, view.zoom), zoom: view.zoom })
          }
          const m: Record<string, () => void> = {
            ArrowLeft: () => pan(-step, 0), ArrowRight: () => pan(step, 0), ArrowUp: () => pan(0, -step), ArrowDown: () => pan(0, step),
            '+': () => zoomBtn(1), '=': () => zoomBtn(1), '-': () => zoomBtn(-1), _: () => zoomBtn(-1),
            Escape: () => select(null),
          }
          if (m[e.key]) (e.preventDefault(), m[e.key]())
        }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button,a,[data-map-popup]')) return
          cancelAnimationFrame(anim.current)
          e.currentTarget.setPointerCapture(e.pointerId)
          ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const ps = [...ptrs.current.values()]
          const c = latLngToWorld(view.center, view.zoom)
          if (ps.length === 2) {
            const mid = local((ps[0].x + ps[1].x) / 2, (ps[0].y + ps[1].y) / 2)
            g.current = { x: 0, y: 0, c, z: view.zoom, dist: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), mid, moved: true }
          } else g.current = { x: e.clientX, y: e.clientY, c, z: view.zoom, moved: false }
        }}
        onPointerMove={(e) => {
          if (!ptrs.current.has(e.pointerId) || !g.current) return
          ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          const s = g.current
          const ps = [...ptrs.current.values()]
          if (ps.length === 2 && s.dist) {
            const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y)
            zoomAround(s.z + Math.log2(d / s.dist), s.mid!.x, s.mid!.y, { center: worldToLatLng(s.c.x, s.c.y, s.z), zoom: s.z })
            return
          }
          const dx = e.clientX - s.x
          const dy = e.clientY - s.y
          if (!s.moved && Math.abs(dx) + Math.abs(dy) < 4) return
          s.moved = true
          setDragging(true)
          setView({ center: worldToLatLng(s.c.x - dx, s.c.y - dy, s.z), zoom: s.z })
        }}
        onPointerUp={(e) => {
          const s = g.current
          ptrs.current.delete(e.pointerId)
          if (ptrs.current.size) return
          setDragging(false)
          g.current = null
          if (s && !s.moved) {
            const p = local(e.clientX, e.clientY)
            if (selected !== null) select(null)
            onMapClick?.(toLatLng(p.x, p.y))
          }
        }}
        onPointerCancel={(e) => {
          ptrs.current.delete(e.pointerId)
          g.current = null
          setDragging(false)
        }}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button,a,[data-map-popup]')) return
          const p = local(e.clientX, e.clientY)
          zoomAround(view.zoom + (e.shiftKey ? -1 : 1), p.x, p.y)
        }}
      >
        {/* Tile */}
        <div className="pointer-events-none absolute inset-0" {...darkAttr}>
          {tiles.map((tl) => (
            <img
              key={tl.key}
              src={tl.url}
              alt=""
              draggable={false}
              decoding="async"
              className="absolute max-w-none"
              style={{ left: tl.x, top: tl.y, width: tl.size + 0.5, height: tl.size + 0.5, zIndex: tl.level }}
              onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
            />
          ))}
        </div>

        {/* Hình vẽ */}
        {(shapes.length > 0 || me) && w > 0 && (
          <svg className="pointer-events-none absolute inset-0 overflow-visible" width={w} height={h} aria-hidden>
            {shapes.map((s, i) => {
              const col = colorOf(s.color)
              if (s.type === 'circle') {
                const p = toScreen(s.center)
                return <circle key={i} cx={p.x} cy={p.y} r={s.radius / metersPerPx(s.center[0], view.zoom)} fill={col} fillOpacity={s.fillOpacity ?? 0.18} stroke={col} strokeWidth={2} />
              }
              const d = s.points.map((pt) => toScreen(pt)).map((p, j) => `${j ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('') + (s.type === 'polygon' ? 'Z' : '')
              return s.type === 'polygon' ? (
                <path key={i} d={d} fill={col} fillOpacity={s.fillOpacity ?? 0.18} stroke={col} strokeWidth={2} strokeLinejoin="round" />
              ) : (
                <path key={i} d={d} fill="none" stroke={col} strokeWidth={s.width ?? 3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dashed ? '8 6' : undefined} />
              )
            })}
            {me && (() => {
              const p = toScreen(me.pos)
              return (
                <g>
                  <circle cx={p.x} cy={p.y} r={Math.max(8, me.acc / mpp)} fill={COLORS.brand} fillOpacity={0.12} stroke={COLORS.brand} strokeOpacity={0.4} />
                  <circle cx={p.x} cy={p.y} r={7} fill={COLORS.brand} stroke="white" strokeWidth={3} />
                </g>
              )
            })()}
          </svg>
        )}

        {/* Ghim */}
        {items.map((it) =>
          it.kind === 'cluster' ? (
            <button
              key={'c' + it.items.map((m) => m.id).join('-')}
              type="button"
              aria-label={`${t('clusterN', it.items.length)}: ${it.items.slice(0, 5).map((m) => m.label).join(', ')}${it.items.length > 5 ? '…' : ''}`}
              onClick={() => {
                const pts = it.items.map((m) => m.position)
                const v = zoomToFit(pts, w, h, 80, maxZoom)
                flyTo(v.center, Math.max(Math.min(v.zoom, maxZoom), Math.min(maxZoom, view.zoom + 2)))
              }}
              className="absolute grid -translate-1/2 cursor-pointer place-items-center rounded-full border-2 border-white bg-brand font-sans text-200 font-semibold text-fg-on-brand shadow-8 outline-none transition-transform hover:scale-110 focus-visible:ring-fluent"
              style={{ left: it.x, top: it.y, width: 30 + Math.min(18, it.items.length * 1.5), height: 30 + Math.min(18, it.items.length * 1.5), zIndex: 30 }}
            >
              {it.items.length}
            </button>
          ) : (
            <button
              key={it.m.id}
              type="button"
              aria-expanded={it.m.content ? it.m.id === selected : undefined}
              aria-pressed={!it.m.content ? it.m.id === selected : undefined}
              data-marker-id={it.m.id}
              onClick={() => select(it.m.id === selected ? null : it.m.id)}
              className="group/pin absolute cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:[&>span:first-child]:ring-fluent focus-visible:[&>span:first-child]:rounded-full"
              style={{ left: it.x - 14, top: it.y - 36, zIndex: it.m.id === selected ? 40 : 20 + Math.round((it.y / Math.max(1, h)) * 9) }}
            >
              <Pin color={colorOf(it.m.color)} icon={it.m.icon} text={it.m.text} selected={it.m.id === selected} />
              <span className="sr-only">{it.m.label}</span>
              {it.m.id !== selected && (
                <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 rounded bg-inverted px-1.5 py-0.5 text-200 whitespace-nowrap text-fg-inverted shadow-8 group-hover/pin:block group-focus-visible/pin:block">{it.m.label}</span>
              )}
            </button>
          ),
        )}

        {/* Popup */}
        {sel && selPt && sel.content && (
          <div
            ref={popupRef}
            data-map-popup
            role="dialog"
            aria-label={sel.label}
            className={cn('absolute z-50 w-64 max-w-[calc(100%-24px)] -translate-x-1/2 cursor-auto rounded-md bg-surface p-3 pe-8 text-300 text-fg shadow-16', !below && '-translate-y-full')}
            style={{ left: popupLeft, top: below ? selPt.y + 10 : selPt.y - 50 }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                select(null)
                ;(box.current?.querySelector(`[data-marker-id="${CSS.escape(String(sel.id))}"]`) as HTMLElement | null)?.focus()
              }
            }}
          >
            <button type="button" aria-label={t('close')} onClick={() => select(null)} className="absolute top-1.5 right-1.5 grid size-6 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-3 outline-none hover:bg-hover hover:text-fg focus-visible:ring-fluent">
              <BongIcon name="dismiss" size={14} />
            </button>
            {sel.content}
            <span aria-hidden className={cn('absolute size-3 -translate-x-1/2 rotate-45 bg-surface', below ? 'bottom-full translate-y-1.5' : 'top-full -translate-y-1.5')} style={{ left: Math.min(Math.max(selPt.x - popupLeft + 128, 16), 240) }} />
          </div>
        )}
      </div>

      {children && <div className="absolute top-3 left-3 z-[60]">{children}</div>}

      {/* Nút điều khiển */}
      <div className="absolute top-3 right-3 z-[60] flex flex-col gap-2">
        {controls.zoom !== false && (
          <div className="flex flex-col overflow-hidden rounded-md border border-stroke-2 shadow-4 [&>button+button]:border-t [&>button+button]:border-stroke-2">
            <button type="button" aria-label={t('zoomIn')} title={t('zoomIn')} className={ctl} disabled={view.zoom >= maxZoom} onClick={() => zoomBtn(1)}><BongIcon name="add" size={16} /></button>
            <button type="button" aria-label={t('zoomOut')} title={t('zoomOut')} className={ctl} disabled={view.zoom <= minZoom} onClick={() => zoomBtn(-1)}><BongIcon name="subtract" size={16} /></button>
          </div>
        )}
        {(controls.locate || controls.reset) && (
          <div className="flex flex-col overflow-hidden rounded-md border border-stroke-2 shadow-4 [&>button+button]:border-t [&>button+button]:border-stroke-2">
            {controls.locate && <button type="button" aria-label={t('myLocation')} title={locErr ? t('locationError') : t('myLocation')} className={cn(ctl, locErr && 'text-danger')} onClick={locate}><BongIcon name="my-location" size={16} /></button>}
            {controls.reset && (
              <button type="button" aria-label={t('resetView')} title={t('resetView')} className={ctl} onClick={() => { const v = initial.current; if (v) flyTo(v.center, v.zoom, 350); select(null) }}>
                <BongIcon name="zoom-fit" size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Thước tỷ lệ + ghi công */}
      <ScaleBar mpp={mpp} />
      <div className="absolute right-0 bottom-0 z-[60] rounded-ss bg-surface/85 px-1.5 py-0.5 text-100 text-fg-3 [&_a]:text-fg-2 [&_a]:underline-offset-2 hover:[&_a]:underline">
        {attribution ?? (tileUrl === OSM ? <>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></> : null)}
      </div>
      <span id={helpId} className="sr-only">{t('mapHelp')}</span>
    </div>
  )
}

function ScaleBar({ mpp }: { mpp: number }) {
  const target = mpp * 90 // ~90 px
  const pow = 10 ** Math.floor(Math.log10(target))
  const nice = [1, 2, 5, 10].map((k) => k * pow).filter((v) => v <= target).at(-1) ?? pow
  const px = nice / mpp
  const text = nice >= 1000 ? `${nice / 1000} km` : `${nice} m`
  return (
    <div aria-hidden className="absolute bottom-1 left-2 z-[60] flex flex-col items-start text-100 font-semibold text-fg-2 [text-shadow:0_0_3px_var(--bong-bg)]">
      {text}
      <span className="h-1.5 border-x-2 border-b-2 border-fg-2" style={{ width: px }} />
    </div>
  )
}
