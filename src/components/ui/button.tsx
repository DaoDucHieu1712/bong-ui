// Sinh từ shadcn/ui (Base UI) @e6e247e + style "fluent" bởi scripts/shadcn-sync.mjs — trong repo BongUI đừng sửa tay:
// đổi giao diện ở registry/style-fluent.css rồi chạy `npm run ui:sync`. Trong dự án đã `shadcn add` thì file là của bạn, sửa thoải mái.
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "rounded-md border border-transparent bg-clip-padding text-sm font-semibold outline-none focus-visible:ring-fluent aria-invalid:border-destructive [&_svg:not([class*='size-'])]:size-4 group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-brand-hover active:bg-brand-pressed",
        outline: "border-stroke bg-background text-foreground hover:border-stroke-hover hover:bg-hover active:bg-pressed aria-expanded:bg-pressed",
        secondary: "bg-secondary text-secondary-foreground hover:bg-hover active:bg-pressed aria-expanded:bg-pressed",
        ghost: "text-foreground hover:bg-hover active:bg-pressed aria-expanded:bg-pressed",
        destructive: "bg-destructive text-fg-on-status hover:bg-danger-hover active:bg-danger-pressed",
        link: "text-brand-fg underline-offset-4 hover:underline",
      },
      size: {
        default: "h-ctl-md gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-5",
        xs: "h-6 gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-ctl-sm gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-4",
        lg: "h-ctl-lg gap-1.5 px-4 text-base [&_svg:not([class*='size-'])]:size-6",
        icon: "size-ctl-md [&_svg:not([class*='size-'])]:size-5",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-ctl-sm rounded-md [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-ctl-lg [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
