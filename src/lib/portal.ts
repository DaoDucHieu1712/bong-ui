import { createContext, useContext } from 'react'

/**
 * Nơi gắn popup / hộp thoại của component shadcn (Base UI Portal `container`).
 * Mặc định null → document.body. BongProvider scope="local" đặt giá trị này để popup nằm trong vùng theme cục bộ.
 * (Bản vá nhỏ của BongUI trên shadcn — scripts/shadcn-sync.mjs tự chèn container={usePortalContainer()} vào các Portal.)
 */
export const PortalContainerContext = createContext<HTMLElement | null>(null)
export const usePortalContainer = () => useContext(PortalContainerContext) ?? undefined
