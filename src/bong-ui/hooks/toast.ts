import { useSyncExternalStore } from 'react'

export type ToastIntent = 'info' | 'success' | 'warning' | 'error'

export interface ToastOptions {
  title?: string
  message?: string
  intent?: ToastIntent
  /** ms; 0 = không tự đóng */
  duration?: number
  action?: { label: string; onClick: () => void }
}
export interface ToastItem extends ToastOptions {
  id: number
  intent: ToastIntent
  duration: number
}

let seq = 0
let items: ToastItem[] = []
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function dismiss(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  items = items.filter((t) => t.id !== id)
  emit()
}

function show(opts: ToastOptions) {
  const item: ToastItem = { intent: 'info', duration: 5000, ...opts, id: ++seq }
  items = [...items, item]
  if (items.length > 5) dismiss(items[0].id)
  if (item.duration > 0) timers.set(item.id, setTimeout(() => dismiss(item.id), item.duration))
  emit()
  return item.id
}

const make =
  (intent: ToastIntent) =>
  (title: string, message?: string, opts: Omit<ToastOptions, 'title' | 'message' | 'intent'> = {}) =>
    show({ ...opts, title, message, intent })

/** Dùng ở bất kỳ đâu (kể cả ngoài component): toast.success('Đã lưu') */
export const toast = {
  show,
  dismiss,
  info: make('info'),
  success: make('success'),
  warning: make('warning'),
  error: make('error'),
  clear: () => [...items].forEach((t) => dismiss(t.id)),
}
export const useToast = () => toast

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
/** Danh sách toast hiện có (BongToaster dùng) */
export const useToasts = () => useSyncExternalStore(subscribe, () => items, () => items)
