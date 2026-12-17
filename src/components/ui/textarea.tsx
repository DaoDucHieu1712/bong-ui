// Sinh từ shadcn/ui (Base UI) @e6e247e + style "fluent" bởi scripts/shadcn-sync.mjs — trong repo BongUI đừng sửa tay:
// đổi giao diện ở registry/style-fluent.css rồi chạy `npm run ui:sync`. Trong dự án đã `shadcn add` thì file là của bạn, sửa thoải mái.
import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "rounded-md border border-input border-b-stroke-accessible bg-background px-2.5 py-1.5 text-sm transition-colors placeholder:text-fg-4 hover:border-stroke-hover hover:border-b-stroke-pressed focus-visible:border-b-primary focus-visible:shadow-[inset_0_-1px_0_var(--primary)] aria-invalid:border-destructive aria-invalid:border-b-destructive disabled:bg-muted disabled:text-fg-disabled flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
