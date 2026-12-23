import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import type { IconName } from './icons'

export interface VideoSource { src: string; type?: string }
export interface VideoTrack { src: string; srclang: string; label: string; kind?: 'subtitles' | 'captions'; default?: boolean }
export interface VideoChapter { time: number; title: string }

export interface VideoHandle {
  play(): Promise<void> | undefined
  pause(): void
  seek(seconds: number): void
  readonly element: HTMLVideoElement | null
}

export interface VideoProps {
  /** URL, danh sách nguồn (nhiều định dạng), hoặc link YouTube / Vimeo (tự nhúng iframe) */
  src: string | VideoSource[]
  poster?: string
  /** Tiêu đề hiện trên video và làm nhãn cho trình đọc màn hình */
  title?: string
  tracks?: VideoTrack[]
  /** Mốc chương: chấm trên thanh tua + tên chương khi rê chuột */
  chapters?: VideoChapter[]
  /** Tỷ lệ khung, mặc định 16/9 */
  ratio?: number | string
  autoPlay?: boolean
  muted?: boolean
  loop?: boolean
  /** Các tốc độ phát. Mặc định 0,5 – 2 */
  rates?: number[]
  /** Nhớ vị trí đang xem theo key (localStorage) và mở lại từ đó */
  resumeKey?: string
  /** Bo góc. Mặc định medium */
  radius?: 'none' | 'medium' | 'large'
  className?: string
  onTimeUpdate?: (seconds: number, duration: number) => void
  onEnded?: () => void
  /** YouTube / Vimeo: chỉ hiện ảnh bìa + nút phát, bấm mới tải iframe (nhẹ trang, không cookie trước khi xem). Mặc định true */
  embedFacade?: boolean
  /** Lớp phủ tuỳ ý (logo, watermark…) */
  overlay?: ReactNode
  ref?: Ref<VideoHandle>
}

const fmt = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + ':' + String(sec).padStart(2, '0')
}

/** Link YouTube / Vimeo → URL nhúng (youtube-nocookie để không đặt cookie theo dõi) */
export function videoEmbedUrl(url: string, opts: { autoPlay?: boolean; muted?: boolean; loop?: boolean } = {}): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)
  const q = (o: Record<string, string | number | undefined>) => Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${v}`).join('&')
  if (yt) {
    const start = url.match(/[?&]t=(\d+)/)?.[1]
    return `https://www.youtube-nocookie.com/embed/${yt[1]}?${q({ rel: 0, modestbranding: 1, autoplay: opts.autoPlay ? 1 : undefined, mute: opts.muted ? 1 : undefined, loop: opts.loop ? 1 : undefined, playlist: opts.loop ? yt[1] : undefined, start })}`
  }
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?${q({ dnt: 1, autoplay: opts.autoPlay ? 1 : undefined, muted: opts.muted ? 1 : undefined, loop: opts.loop ? 1 : undefined })}`
  return null
}

function CtlButton({ icon, label, onClick, pressed, className, ...rest }: { icon: IconName; label: string; onClick: () => void; pressed?: boolean; className?: string } & Record<`aria-${string}`, unknown>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn('grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-white outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white', className)}
      {...rest}
    >
      <BongIcon name={icon} size={20} strokeWidth={icon === 'play' || icon === 'pause' ? 0 : 1.6} className={icon === 'play' || icon === 'pause' ? 'fill-current' : undefined} />
    </button>
  )
}

/**
 * Trình phát video HTML5 với thanh điều khiển kiểu Fluent: phát / dừng, tua (có thời gian khi rê, phần đã tải, chương),
 * âm lượng, tốc độ, phụ đề, hình trong hình, toàn màn hình. Link YouTube / Vimeo được nhúng bằng iframe.
 * Phím (khi đang focus video): Space / K phát-dừng · ← → 5 giây · J L 10 giây · ↑ ↓ âm lượng · M tắt tiếng · F toàn màn hình · C phụ đề · 0–9 nhảy tới %.
 */
export function BongVideo({
  src, poster, title, tracks, chapters, ratio = 16 / 9, autoPlay, muted: mutedProp, loop, rates = [0.5, 0.75, 1, 1.25, 1.5, 2], resumeKey,
  radius = 'medium', className, onTimeUpdate, onEnded, overlay, embedFacade = true, ref,
}: VideoProps) {
  const t = useT()
  const root = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(!!autoPlay)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(!!mutedProp)
  const [rate, setRate] = useState(1)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState(false)
  const [full, setFull] = useState(false)
  const [captionIdx, setCaptionIdx] = useState(() => tracks?.findIndex((x) => x.default) ?? -1)
  const [menu, setMenu] = useState<null | 'speed' | 'captions'>(null)
  const [idle, setIdle] = useState(false)
  const [hover, setHover] = useState<{ x: number; time: number } | null>(null)
  const [flash, setFlash] = useState<{ icon: IconName; text?: string; k: number } | null>(null)
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const scrubbing = useRef(false)

  const [embedOn, setEmbedOn] = useState(!embedFacade || !!autoPlay)
  const embed = typeof src === 'string' ? videoEmbedUrl(src, { autoPlay: autoPlay || (embedFacade && embedOn), muted: mutedProp, loop }) : null
  const ytId = typeof src === 'string' ? src.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] : undefined
  const [thumbOk, setThumbOk] = useState(true)

  useImperativeHandle(ref, () => ({
    play: () => video.current?.play(),
    pause: () => video.current?.pause(),
    seek: (s) => { if (video.current) video.current.currentTime = s },
    get element() { return video.current },
  }))

  const poke = useCallback(() => {
    setIdle(false)
    clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setIdle(true), 2500)
  }, [])
  useEffect(() => () => clearTimeout(idleTimer.current), [])

  const show = (icon: IconName, text?: string) => setFlash({ icon, text, k: Date.now() })
  useEffect(() => {
    if (!flash) return
    const id = setTimeout(() => setFlash(null), 650)
    return () => clearTimeout(id)
  }, [flash])

  const v = () => video.current
  const toggle = () => {
    const el = v()
    if (!el) return
    setStarted(true)
    if (el.paused || el.ended) el.play()?.catch(() => {})
    else el.pause()
  }
  const seekTo = (s: number) => {
    const el = v()
    if (!el || !Number.isFinite(el.duration)) return
    el.currentTime = Math.max(0, Math.min(el.duration, s))
    setTime(el.currentTime)
  }
  const setVol = (x: number) => {
    const el = v()
    if (!el) return
    el.volume = Math.max(0, Math.min(1, x))
    el.muted = el.volume === 0
  }
  const toggleMute = () => {
    const el = v()
    if (!el) return
    if (el.muted && el.volume === 0) el.volume = 0.5
    el.muted = !el.muted
  }
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else root.current?.requestFullscreen?.().catch(() => {})
  }
  const togglePip = async () => {
    const el = v()
    if (!el) return
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture()
      else await el.requestPictureInPicture()
    } catch { /* trình duyệt không hỗ trợ */ }
  }
  const chooseCaption = (i: number) => {
    setCaptionIdx(i)
    setMenu(null)
  }
  // Phụ đề tự vẽ (mode = hidden) để nằm trên thanh điều khiển và theo font của BongUI
  const [cue, setCue] = useState('')
  useEffect(() => {
    const el = v()
    if (!el) return
    const list = Array.from(el.textTracks)
    list.forEach((tt, i) => (tt.mode = i === captionIdx ? 'hidden' : 'disabled'))
    const tt = list[captionIdx]
    setCue('')
    if (!tt) return
    const on = () => setCue(Array.from(tt.activeCues ?? []).map((c) => (c as VTTCue).text).join('\n'))
    tt.addEventListener('cuechange', on)
    on()
    return () => tt.removeEventListener('cuechange', on)
  }, [captionIdx, tracks])

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  // khôi phục vị trí đã xem
  useEffect(() => {
    if (!resumeKey || !video.current) return
    const el = video.current
    const restore = () => {
      try {
        const s = Number(localStorage.getItem(`bong-video:${resumeKey}`))
        if (s > 3 && s < el.duration - 5) el.currentTime = s
      } catch { /* localStorage bị chặn */ }
    }
    if (el.readyState >= 1) restore()
    else el.addEventListener('loadedmetadata', restore, { once: true })
  }, [resumeKey])
  const lastSave = useRef(0)

  const pct = (s: number) => (duration ? `${(s / duration) * 100}%` : '0%')
  const posToTime = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect()
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration
  }
  const chapterAt = (s: number) => chapters?.filter((c) => c.time <= s).at(-1)
  const canPip = typeof document !== 'undefined' && 'pictureInPictureEnabled' in document && document.pictureInPictureEnabled
  const radiusCls = { none: 'rounded-none', medium: 'rounded-md', large: 'rounded-lg' }[radius]
  const ar = typeof ratio === 'number' ? String(ratio) : ratio

  if (embed && !embedOn) {
    const thumb = poster ?? (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : undefined)
    return (
      <div className={cn('relative overflow-hidden bg-black text-white', radiusCls, className)} style={{ aspectRatio: typeof ratio === 'number' ? String(ratio) : ratio }}>
        {thumb && thumbOk && <img src={thumb} alt="" loading="lazy" onError={() => setThumbOk(false)} className="absolute inset-0 size-full object-cover" />}
        {title && <div className="absolute inset-x-0 top-0 bg-linear-to-b from-black/60 to-transparent px-4 pt-3 pb-8 text-400 font-semibold">{title}</div>}
        <button type="button" aria-label={`${t('play')}${title ? ': ' + title : ''}`} onClick={() => setEmbedOn(true)} className="group/facade absolute inset-0 grid cursor-pointer place-items-center border-0 bg-transparent outline-none focus-visible:ring-fluent focus-visible:ring-inset">
          <span className="grid size-16 place-items-center rounded-full bg-black/60 backdrop-blur-sm transition group-hover/facade:scale-105 group-hover/facade:bg-brand">
            <BongIcon name="play" size={30} strokeWidth={0} className="ms-1 fill-current" />
          </span>
        </button>
        <span className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/60 px-1.5 py-0.5 text-100 text-white/85">{ytId ? 'YouTube' : 'Vimeo'}</span>
      </div>
    )
  }

  if (embed) {
    return (
      <div className={cn('relative overflow-hidden bg-black', radiusCls, className)} style={{ aspectRatio: ar }}>
        <iframe src={embed} title={title ?? t('videoPlayer')} className="absolute inset-0 size-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" loading="lazy" />
      </div>
    )
  }

  const controlsVisible = !playing || !idle || menu !== null || hover !== null
  const volIcon: IconName = muted || volume === 0 ? 'speaker-mute' : volume < 0.5 ? 'speaker-low' : 'speaker'

  return (
    <div
      ref={root}
      role="region"
      aria-label={title ?? t('videoPlayer')}
      tabIndex={0}
      className={cn('group/video @container relative isolate overflow-hidden bg-black text-white outline-none focus-visible:ring-fluent', radiusCls, full && 'rounded-none', !controlsVisible && 'cursor-none', className)}
      style={full ? undefined : { aspectRatio: ar }}
      onPointerMove={poke}
      onPointerLeave={() => playing && setIdle(true)}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).closest('[role=menu],[role=slider]') && e.key !== 'Escape') return
        const el = v()
        if (!el) return
        const k = e.key
        const act: Record<string, () => void> = {
          ' ': toggle, k: toggle, K: toggle,
          ArrowLeft: () => (seekTo(el.currentTime - 5), show('rotate-left', '−5s')),
          ArrowRight: () => (seekTo(el.currentTime + 5), show('rotate-right', '+5s')),
          j: () => (seekTo(el.currentTime - 10), show('rotate-left', '−10s')),
          l: () => (seekTo(el.currentTime + 10), show('rotate-right', '+10s')),
          ArrowUp: () => (setVol(el.volume + 0.1), show('speaker', `${Math.round(Math.min(1, el.volume + 0.1) * 100)}%`)),
          ArrowDown: () => (setVol(el.volume - 0.1), show('speaker-low', `${Math.round(Math.max(0, el.volume - 0.1) * 100)}%`)),
          m: toggleMute, M: toggleMute, f: toggleFull, F: toggleFull,
          c: () => tracks?.length && chooseCaption(captionIdx >= 0 ? -1 : 0),
          Home: () => seekTo(0), End: () => seekTo(el.duration),
          Escape: () => setMenu(null),
        }
        if (/^[0-9]$/.test(k) && duration) act[k] = () => seekTo((Number(k) / 10) * duration)
        if (act[k] && !(k === ' ' && (e.target as HTMLElement).tagName === 'BUTTON')) {
          e.preventDefault()
          poke()
          act[k]()
        }
      }}
    >
      <video
        ref={video}
        poster={poster}
        autoPlay={autoPlay}
        muted={mutedProp}
        loop={loop}
        playsInline
        preload="metadata"
        crossOrigin={tracks?.length ? 'anonymous' : undefined}
        className="absolute inset-0 size-full bg-black object-contain"
        src={typeof src === 'string' ? src : undefined}
        onClick={() => (toggle(), poke())}
        onDoubleClick={toggleFull}
        onPlay={() => (setPlaying(true), setError(false), poke())}
        onPause={() => setPlaying(false)}
        onEnded={() => (setPlaying(false), onEnded?.())}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onError={() => setError(true)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onVolumeChange={(e) => (setVolume(e.currentTarget.volume), setMuted(e.currentTarget.muted))}
        onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
        onProgress={(e) => {
          const b = e.currentTarget.buffered
          if (b.length) setBuffered(b.end(b.length - 1))
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget
          if (!scrubbing.current) setTime(el.currentTime)
          onTimeUpdate?.(el.currentTime, el.duration)
          if (resumeKey && Math.abs(el.currentTime - lastSave.current) > 2) {
            lastSave.current = el.currentTime
            try { localStorage.setItem(`bong-video:${resumeKey}`, String(el.ended ? 0 : el.currentTime)) } catch { /* bỏ qua */ }
          }
        }}
      >
        {Array.isArray(src) && src.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
        {tracks?.map((tr, i) => <track key={tr.src} src={tr.src} srcLang={tr.srclang} label={tr.label} kind={tr.kind ?? 'subtitles'} default={i === captionIdx} />)}
      </video>

      {overlay}

      {cue && (
        <div aria-live="off" className={cn('pointer-events-none absolute inset-x-0 flex justify-center px-6 text-center transition-[bottom] duration-200', (controlsVisible && started) ? 'bottom-20' : 'bottom-5')}>
          <span className="rounded bg-black/75 px-2 py-0.5 text-[clamp(13px,2.4cqw,22px)] leading-snug whitespace-pre-line text-white">{cue.replace(/<[^>]+>/g, '')}</span>
        </div>
      )}

      {/* Tiêu đề */}
      {title && (
        <div className={cn('pointer-events-none absolute inset-x-0 top-0 bg-linear-to-b from-black/60 to-transparent px-4 pt-3 pb-8 text-400 font-semibold transition-opacity duration-200', controlsVisible ? 'opacity-100' : 'opacity-0')}>
          {title}
        </div>
      )}

      {/* Nút phát lớn */}
      {!playing && !error && (
        <button type="button" aria-label={t('play')} onClick={toggle} className="absolute top-1/2 left-1/2 grid size-16 -translate-1/2 cursor-pointer place-items-center rounded-full border-0 bg-black/55 text-white outline-none backdrop-blur-sm transition hover:scale-105 hover:bg-brand focus-visible:ring-2 focus-visible:ring-white">
          <BongIcon name="play" size={30} strokeWidth={0} className="ms-1 fill-current" />
        </button>
      )}
      {waiting && playing && <span aria-hidden className="absolute top-1/2 left-1/2 size-10 -translate-1/2 animate-spin rounded-full border-3 border-white/30 border-t-white" />}
      {flash && (
        <span key={flash.k} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 flex -translate-1/2 animate-out flex-col items-center gap-1 rounded-lg bg-black/55 px-4 py-3 text-300 font-semibold duration-700 fade-out-0 zoom-out-110">
          <BongIcon name={flash.icon} size={24} />
          {flash.text}
        </span>
      )}
      {error && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/80 text-center text-white/85">
          <BongIcon name="video" size={40} />
          <span className="text-300">{t('videoError')}</span>
        </div>
      )}

      {/* Thanh điều khiển */}
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t from-black/75 via-black/40 to-transparent px-3 pt-10 pb-2 transition-opacity duration-200',
          controlsVisible || !started ? 'opacity-100' : 'pointer-events-none opacity-0',
          !started && 'hidden',
        )}
      >
        {/* Thanh tua */}
        <div
          ref={bar}
          role="slider"
          tabIndex={0}
          aria-label={t('seek')}
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration) || 0}
          aria-valuenow={Math.floor(time)}
          aria-valuetext={t('timeOf', fmt(time), fmt(duration))}
          className="group/bar relative flex h-4 cursor-pointer touch-none items-center outline-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            scrubbing.current = true
            setTime(posToTime(e.clientX))
          }}
          onPointerMove={(e) => {
            const s = posToTime(e.clientX)
            setHover({ x: e.clientX - bar.current!.getBoundingClientRect().left, time: s })
            if (scrubbing.current) setTime(s)
          }}
          onPointerUp={(e) => {
            if (!scrubbing.current) return
            scrubbing.current = false
            seekTo(posToTime(e.clientX))
          }}
          onPointerLeave={() => !scrubbing.current && setHover(null)}
          onKeyDown={(e) => {
            const el = v()
            if (!el) return
            const step = e.shiftKey ? 10 : 5
            const m: Record<string, number> = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, PageDown: -30, PageUp: 30 }
            if (e.key in m) (e.preventDefault(), e.stopPropagation(), seekTo(el.currentTime + m[e.key]))
            else if (e.key === 'Home') (e.preventDefault(), e.stopPropagation(), seekTo(0))
            else if (e.key === 'End') (e.preventDefault(), e.stopPropagation(), seekTo(el.duration))
          }}
        >
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/30 transition-[height] group-hover/bar:h-1.5 group-focus-visible/bar:h-1.5">
            <div className="absolute inset-y-0 left-0 bg-white/45" style={{ width: pct(buffered) }} />
            <div className="absolute inset-y-0 left-0 bg-brand" style={{ width: pct(time) }} />
            {chapters?.filter((c) => c.time > 0).map((c) => <span key={c.time} className="absolute inset-y-0 w-0.5 bg-black/70" style={{ left: pct(c.time) }} />)}
          </div>
          <span className="pointer-events-none absolute top-1/2 size-3 -translate-1/2 scale-0 rounded-full bg-brand shadow-4 transition-transform group-hover/bar:scale-100 group-focus-visible/bar:scale-100 group-focus-visible/bar:ring-2 group-focus-visible/bar:ring-white" style={{ left: pct(time) }} />
          {hover && duration > 0 && (
            <span className="pointer-events-none absolute bottom-5 -translate-x-1/2 rounded bg-black/85 px-1.5 py-0.5 text-center text-200 whitespace-nowrap tabular-nums" style={{ left: Math.max(24, Math.min(hover.x, (bar.current?.clientWidth ?? 0) - 24)) }}>
              {chapterAt(hover.time) && <span className="block font-semibold">{chapterAt(hover.time)!.title}</span>}
              {fmt(hover.time)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <CtlButton icon={playing ? 'pause' : 'play'} label={playing ? t('pause') : t('play')} onClick={toggle} />
          <div className="group/vol flex items-center">
            <CtlButton icon={volIcon} label={muted ? t('unmute') : t('mute')} onClick={toggleMute} />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              aria-label={t('volume')}
              onChange={(e) => setVol(Number(e.target.value))}
              className="h-1 w-0 cursor-pointer accent-white opacity-0 transition-all duration-150 group-focus-within/vol:ms-1 group-focus-within/vol:w-20 group-focus-within/vol:opacity-100 group-hover/vol:ms-1 group-hover/vol:w-20 group-hover/vol:opacity-100"
            />
          </div>
          <span className="ms-1 text-200 whitespace-nowrap tabular-nums">
            {fmt(time)} <span className="text-white/65">/ {fmt(duration)}</span>
          </span>
          {chapters && chapterAt(time) && <span className="ms-2 hidden truncate text-200 text-white/80 sm:inline">· {chapterAt(time)!.title}</span>}
          <span className="flex-1" />

          {!!tracks?.length && (
            <div className="relative">
              <CtlButton icon="cc" label={t('captions')} pressed={captionIdx >= 0} aria-haspopup="menu" aria-expanded={menu === 'captions'} onClick={() => setMenu(menu === 'captions' ? null : 'captions')} className={captionIdx >= 0 ? 'bg-white/20' : undefined} />
              {menu === 'captions' && (
                <VideoMenu label={t('captions')} onClose={() => setMenu(null)} items={[{ label: t('captionsOff'), checked: captionIdx < 0, onSelect: () => chooseCaption(-1) }, ...tracks.map((tr, i) => ({ label: tr.label, checked: i === captionIdx, onSelect: () => chooseCaption(i) }))]} />
              )}
            </div>
          )}
          <div className="relative">
            <button type="button" aria-label={t('speed')} title={t('speed')} aria-haspopup="menu" aria-expanded={menu === 'speed'} onClick={() => setMenu(menu === 'speed' ? null : 'speed')} className="h-8 min-w-10 cursor-pointer rounded-md border-0 bg-transparent px-1.5 font-sans text-200 font-semibold text-white tabular-nums outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white">
              {rate === 1 ? '1×' : `${rate}×`}
            </button>
            {menu === 'speed' && (
              <VideoMenu label={t('speed')} onClose={() => setMenu(null)} items={rates.map((r) => ({ label: r === 1 ? `1× · ${t('speedNormal')}` : `${r}×`, checked: r === rate, onSelect: () => { if (video.current) video.current.playbackRate = r; setMenu(null) } }))} />
            )}
          </div>
          {canPip && <CtlButton icon="pip" label={t('pip')} onClick={togglePip} />}
          <CtlButton icon={full ? 'full-screen-exit' : 'full-screen'} label={full ? t('exitFullscreen') : t('fullscreen')} onClick={toggleFull} />
        </div>
      </div>
    </div>
  )
}

function VideoMenu({ label, items, onClose }: { label: string; items: { label: string; checked: boolean; onSelect: () => void }[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ;(ref.current?.querySelector('[aria-checked=true]') as HTMLElement | null ?? ref.current?.querySelector('button'))?.focus()
    const off = (e: PointerEvent) => !ref.current?.parentElement?.contains(e.target as Node) && onClose()
    document.addEventListener('pointerdown', off)
    return () => document.removeEventListener('pointerdown', off)
  }, [])
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      className="absolute right-0 bottom-10 z-10 flex min-w-36 flex-col rounded-md bg-black/90 py-1 shadow-16 backdrop-blur"
      onKeyDown={(e) => {
        const btns = [...ref.current!.querySelectorAll<HTMLButtonElement>('button')]
        const i = btns.indexOf(document.activeElement as HTMLButtonElement)
        if (e.key === 'ArrowDown') (e.preventDefault(), btns[(i + 1) % btns.length].focus())
        else if (e.key === 'ArrowUp') (e.preventDefault(), btns[(i - 1 + btns.length) % btns.length].focus())
        else if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          ;(ref.current?.parentElement?.querySelector('[aria-haspopup]') as HTMLElement | null)?.focus()
          onClose()
        } else if (e.key === 'Tab') onClose()
      }}
    >
      {items.map((it) => (
        <button key={it.label} type="button" role="menuitemradio" aria-checked={it.checked} tabIndex={-1} onClick={it.onSelect} className="flex cursor-pointer items-center gap-2 border-0 bg-transparent px-3 py-1.5 text-start font-sans text-300 text-white outline-none hover:bg-white/15 focus-visible:bg-white/20">
          <span className="w-4">{it.checked && <BongIcon name="checkmark" size={16} />}</span>
          {it.label}
        </button>
      ))}
    </div>
  )
}
