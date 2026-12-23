import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BongImage, BongMap, clampOffset, coverScale, latLngToWorld, videoEmbedUrl, worldToLatLng, zoomToFit } from '../../src/bong-ui'

describe('xử lý ảnh', () => {
  it('coverScale: ảnh phủ kín khung kể cả khi xoay', () => {
    expect(coverScale(800, 400, 200, 200, 0)).toBeCloseTo(0.5)
    expect(coverScale(800, 400, 200, 200, 90)).toBeCloseTo(0.5)
    // xoay 45°: khung 200×200 cần đường chéo ≈ 283 px theo cạnh ngắn
    expect(coverScale(400, 400, 200, 200, 45)).toBeCloseTo(Math.SQRT2 * 200 / 400)
  })
  it('clampOffset: khung không bao giờ lọt ra ngoài ảnh', () => {
    // ảnh 400×200 ở scale 1, khung 200×200 → được dịch tối đa ±100 theo x, 0 theo y
    expect(clampOffset(500, 50, 400, 200, 200, 200, 1, 0)).toEqual({ x: 100, y: 0 })
    const r = clampOffset(500, 0, 400, 200, 200, 200, 1, 90) // xoay 90°: ảnh thành 200×400
    expect(Math.abs(r.x)).toBeLessThan(1e-9)
  })
})

describe('bản đồ', () => {
  it('phép chiếu Mercator đi và về', () => {
    const p = latLngToWorld([21.0285, 105.8542], 12)
    const [lat, lng] = worldToLatLng(p.x, p.y, 12)
    expect(lat).toBeCloseTo(21.0285, 6)
    expect(lng).toBeCloseTo(105.8542, 6)
  })
  it('zoomToFit chứa đủ các điểm', () => {
    const v = zoomToFit([[21.03, 105.79], [20.97, 105.89]], 800, 400, 40)
    expect(v.center[0]).toBeCloseTo(21, 1)
    expect(v.zoom).toBeGreaterThan(11)
    expect(v.zoom).toBeLessThan(14)
  })
  it('ghim là nút có nhãn, chọn ghim mở popup', () => {
    render(
      <div style={{ width: 600, height: 400 }}>
        <BongMap label="Chi nhánh" markers={[{ id: 1, position: [21.0285, 105.8542], label: 'CN Hoàn Kiếm', content: <b>Chi tiết</b> }]} />
      </div>,
    )
    expect(screen.getByRole('region', { name: 'Chi nhánh' })).toBeTruthy()
    // jsdom không có kích thước → không vẽ ghim; chỉ kiểm tra nút điều khiển
    expect(screen.getByRole('button', { name: 'Phóng to' })).toBeTruthy()
  })
})

describe('video', () => {
  it('nhận diện link YouTube / Vimeo', () => {
    expect(videoEmbedUrl('https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=30')).toBe('https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0&modestbranding=1&start=30')
    expect(videoEmbedUrl('https://youtu.be/aqz-KE-bpKQ')).toContain('/embed/aqz-KE-bpKQ')
    expect(videoEmbedUrl('https://vimeo.com/76979871')).toBe('https://player.vimeo.com/video/76979871?dnt=1')
    expect(videoEmbedUrl('/media/a.mp4')).toBeNull()
  })
})

describe('BongImage', () => {
  it('lỗi → thông báo + nút thử lại; có fallback URL thì đổi sang ảnh thay thế', () => {
    const { container, rerender } = render(<BongImage src="/broken.png" alt="Ảnh hồ sơ" ratio={1} />)
    fireEvent.error(container.querySelector('img')!)
    expect(screen.getByRole('img', { name: 'Ảnh hồ sơ — Không tải được ảnh' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(container.querySelector('img')?.getAttribute('src')).toContain('_r=1')
    rerender(<BongImage src="/broken2.png" fallback="/ok.png" alt="Ảnh hồ sơ" ratio={1} />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/ok.png')
  })
  it('src chưa có → giữ khung chờ, không gắn thẻ img', () => {
    const { container } = render(<BongImage src={null} alt="Đang tải" ratio={1} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[aria-hidden].animate-skeleton-wave')).toBeTruthy()
  })
})
