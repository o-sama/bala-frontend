import { cn } from "@/lib/utils"

/** Wordmark: a small strap with its chip, beside the name in the condensed cut. */
export function BalaWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-primary", className)}>
      <svg viewBox="0 0 28 16" className="h-4 w-7" aria-hidden="true">
        <rect x="0.75" y="0.75" width="26.5" height="14.5" rx="7.25" fill="currentColor" />
        <circle cx="8" cy="8" r="3.25" fill="var(--background)" />
        <circle cx="18" cy="8" r="1" fill="var(--background)" opacity=".7" />
        <circle cx="22" cy="8" r="1" fill="var(--background)" opacity=".7" />
      </svg>
      <span className="text-[1.6rem] font-bold leading-none tracking-tight font-stretch-[80%]">Bala</span>
    </span>
  )
}
