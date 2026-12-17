// jsdom thiếu một số API trình duyệt mà component dùng
class RO { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver ??= RO as unknown as typeof ResizeObserver
Element.prototype.scrollIntoView ??= function () {}

// Vitest không bật globals → Testing Library không tự dọn DOM giữa các test
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
afterEach(() => cleanup())
