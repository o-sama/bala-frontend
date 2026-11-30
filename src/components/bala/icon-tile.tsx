import type { HTMLAttributes } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const iconTileVariants = cva("grid shrink-0 place-items-center [&_svg]:shrink-0", {
  variants: {
    tone: {
      neutral: "bg-muted text-primary",
      selected: "bg-selected text-primary",
      alert: "bg-alert/10 text-alert",
      condition: "bg-condition-panel text-condition-ink",
      sensitivity: "bg-sensitivity-panel text-sensitivity-ink",
      medicine: "bg-medicine-panel text-medicine-ink",
      surface: "bg-card text-primary",
    },
    size: {
      sm: "size-9 rounded-xl [&_svg:not([class*=size-])]:size-5",
      md: "size-10 rounded-xl [&_svg:not([class*=size-])]:size-6",
      lg: "size-14 rounded-2xl [&_svg:not([class*=size-])]:size-7",
    },
  },
  defaultVariants: { tone: "neutral", size: "sm" },
})

type IconTileProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof iconTileVariants>

/**
 * The rounded square behind a section icon. Decorative: the adjacent heading carries the meaning.
 * Icons without their own size class get the tile's default size; an explicit size-* wins.
 */
export function IconTile({ tone, size, className, ...props }: IconTileProps) {
  return <span aria-hidden="true" className={cn(iconTileVariants({ tone, size }), className)} {...props} />
}
