import type { HTMLAttributes } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva("inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold [&_svg]:size-3.5", {
  variants: {
    tone: {
      alert: "bg-alert-strong text-white",
      neutral: "bg-muted text-secondary-foreground",
      selected: "bg-selected text-primary",
    },
  },
  defaultVariants: { tone: "neutral" },
})

type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}
