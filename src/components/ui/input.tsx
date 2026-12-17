// Sinh từ shadcn/ui (Base UI) @e6e247e + style "fluent" bởi scripts/shadcn-sync.mjs — trong repo BongUI đừng sửa tay:
// đổi giao diện ở registry/style-fluent.css rồi chạy `npm run ui:sync`. Trong dự án đã `shadcn add` thì file là của bạn, sửa thoải mái.
import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-8 rounded-md border border-input border-b-stroke-accessible bg-background px-2.5 py-1 text-sm transition-colors placeholder:text-fg-4 file:h-6 file:text-sm file:font-medium hover:border-stroke-hover hover:border-b-stroke-pressed focus-visible:border-b-primary focus-visible:shadow-[inset_0_-1px_0_var(--primary)] aria-invalid:border-destructive aria-invalid:border-b-destructive disabled:bg-muted disabled:text-fg-disabled w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Input }
