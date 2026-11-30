import type { HTMLAttributes } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const accentCardVariants = cva("overflow-hidden rounded-2xl bg-card shadow-sm", {
  variants: {
    /** standard: visitor-facing sections. strong: staff boards that must stand out at a glance. */
    emphasis: {
      standard: "border border-s-4 border-border",
      strong: "border-2 border-s-[6px]",
    },
    // Stripe colours are applied last via compoundVariants: tailwind-merge drops a border-s colour
    // that comes before a general border colour, so the stripe must follow any border tint.
    accent: { primary: "", alert: "", condition: "", sensitivity: "", medicine: "" },
  },
  compoundVariants: [
    { emphasis: "strong", accent: "primary", class: "border-primary/30" },
    { emphasis: "strong", accent: "alert", class: "border-alert/30" },
    { emphasis: "strong", accent: "condition", class: "border-condition-border/60" },
    { emphasis: "strong", accent: "sensitivity", class: "border-sensitivity-border/60" },
    { emphasis: "strong", accent: "medicine", class: "border-medicine-border/60" },
    { accent: "primary", class: "border-s-primary" },
    { accent: "alert", class: "border-s-alert" },
    { accent: "condition", class: "border-s-condition-border" },
    { accent: "sensitivity", class: "border-s-sensitivity-border" },
    { accent: "medicine", class: "border-s-medicine-border" },
  ],
  defaultVariants: { emphasis: "standard", accent: "primary" },
})

type AccentCardProps = HTMLAttributes<HTMLElement> &
  VariantProps<typeof accentCardVariants> & {
    as?: "section" | "div"
  }

/** Card with a coloured start-edge stripe; the colour signals the kind of requirement (allergy, condition, medicine…). */
export function AccentCard({ as: Component = "section", accent, emphasis, className, ...props }: AccentCardProps) {
  return <Component className={cn(accentCardVariants({ accent, emphasis }), className)} {...props} />
}
