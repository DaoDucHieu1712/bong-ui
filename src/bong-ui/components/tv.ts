import { createTV } from 'tailwind-variants/config'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * Khai báo scale riêng của BongUI cho tailwind-merge, để class truyền từ ngoài
 * ghi đè đúng class gốc (vd: text-300 là CỠ CHỮ, không phải màu chữ).
 */
const twMergeConfig = {
  extend: {
    theme: {
      text: ['100', '200', '300', '400', '500', '600', '700'],
      shadow: ['2', '4', '8', '16', '28', '64'],
      ease: ['fluent', 'decel', 'accel'],
      /** Chiều cao control theo mật độ (h-ctl-md, w-ctl-sm…) */
      spacing: ['ctl-sm', 'ctl-md', 'ctl-lg'],
    },
  },
}
export const tv = createTV({ twMergeConfig })
/** Ghép + gộp class có xung đột (dùng khi cần cho phép ghi đè) */
export const cn = extendTailwindMerge(twMergeConfig)
