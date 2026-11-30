import type { ReactNode } from "react"

interface ProfileBandProps {
  name: string
  headingId: string
  /** Short line above the name, e.g. who the screen is for in staff mode. */
  label?: ReactNode
  children?: ReactNode
  tone?: "primary" | "medicine"
}

/** NFC chip with three signal arcs; the arcs animate once on load (see .band-signal). */
function BandChip() {
  return (
    <span className="band-chip" aria-hidden="true">
      <svg viewBox="0 0 32 32" className="band-signal size-8 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="9" cy="16" r="3" fill="currentColor" stroke="none" />
        <path d="M15 10.5a7.5 7.5 0 0 1 0 11" />
        <path d="M19.5 7a12 12 0 0 1 0 18" />
        <path d="M24 3.5a16.5 16.5 0 0 1 0 25" />
      </svg>
    </span>
  )
}

/** The person's name on a strap that mirrors the physical Bala wristband: stitched, with the NFC chip at the start. */
export function ProfileBand({ name, headingId, label, children, tone = "primary" }: ProfileBandProps) {
  return (
    <section className="profile-band" data-tone={tone} aria-labelledby={headingId}>
      <BandChip />
      <div className="min-w-0 py-1">
        {label && <p className="flex items-center gap-1.5 text-sm font-semibold text-white/80">{label}</p>}
        <h1 id={headingId} className="text-[1.65rem] font-bold leading-tight tracking-tight font-stretch-[85%]">{name}</h1>
        {children && <div className="mt-0.5 text-sm text-white/85">{children}</div>}
      </div>
    </section>
  )
}
