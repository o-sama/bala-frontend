import type { HTMLAttributes, ReactNode } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const noticeVariants = cva("flex items-start gap-3 text-sm leading-snug [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0", {
  variants: {
    tone: {
      neutral: "text-muted-foreground",
      danger: "text-alert",
    },
    /** inline: text only. soft: tinted box. strong: bordered box for warnings nobody should miss. */
    emphasis: {
      inline: "",
      soft: "rounded-xl px-4 py-3",
      strong: "rounded-2xl border-2 px-4 py-3 font-bold",
    },
  },
  compoundVariants: [
    { tone: "neutral", emphasis: "soft", class: "bg-muted" },
    { tone: "danger", emphasis: "soft", class: "bg-alert/8" },
    { tone: "danger", emphasis: "strong", class: "border-alert bg-alert/10" },
    { tone: "neutral", emphasis: "strong", class: "border-border bg-muted" },
  ],
  defaultVariants: { tone: "neutral", emphasis: "inline" },
})

type NoticeProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof noticeVariants> & {
    icon?: ReactNode
  }

/** One message pattern for errors, warnings and statuses. Danger defaults to role="alert", others to "status". */
export function Notice({ tone, emphasis, icon, role, className, children, ...props }: NoticeProps) {
  return (
    <div role={role ?? (tone === "danger" ? "alert" : "status")} className={cn(noticeVariants({ tone, emphasis }), className)} {...props}>
      {icon}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
