import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge biết thêm các token riêng của BongUI (cỡ chữ 100–700, bóng Fluent, chiều cao control)
// để `cn('text-300', 'text-400')` hay `cn('shadow-4', 'shadow-16')` gộp đúng.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['100', '200', '300', '400', '500', '600', '700'],
      shadow: ['2', '4', '8', '16', '28', '64'],
      ease: ['fluent', 'decel', 'accel'],
      spacing: ['ctl-sm', 'ctl-md', 'ctl-lg'],
    },
    classGroups: {
      'outline-style': ['ring-fluent'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
