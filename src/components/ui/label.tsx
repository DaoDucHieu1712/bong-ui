// Sinh từ shadcn/ui (Base UI) @e6e247e + style "fluent" bởi scripts/shadcn-sync.mjs — trong repo BongUI đừng sửa tay:
// đổi giao diện ở registry/style-fluent.css rồi chạy `npm run ui:sync`. Trong dự án đã `shadcn add` thì file là của bạn, sửa thoải mái.
"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "gap-2 text-sm leading-none font-medium group-data-[disabled=true]:opacity-50 peer-disabled:opacity-50 flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed",
        className
      )}
      {...props}
    />
  )
}

export { Label }
