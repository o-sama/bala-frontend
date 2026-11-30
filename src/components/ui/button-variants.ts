import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/** Exported so links can look like buttons: <a className={buttonVariants()}>. */
const baseButtonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border border-border bg-card text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 px-3",
        lg: "h-12 px-5 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)

export type ButtonVariantProps = VariantProps<typeof baseButtonVariants> & { className?: string }

/** Button classes; a passed className wins over the variant's conflicting utilities (via tailwind-merge). */
export function buttonVariants({ className, ...variants }: ButtonVariantProps = {}) {
  return cn(baseButtonVariants(variants), className)
}
