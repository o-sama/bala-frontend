import { useId, useState } from "react"
import { Check, Copy } from "lucide-react"

import { Button } from "@/components/ui/button"
import { bookingCopy } from "@/features/profile/booking-copy"
import { getBookingSummary, getPublicProfileUrl } from "@/features/profile/booking-summary"
import type { PublicProfile } from "@/features/profile/profile-data"
import type { SupportedLanguage } from "@/features/profile/translations"
import { Notice } from "@/components/bala/notice"

interface BookingSummaryButtonProps {
  profile: PublicProfile
  language: SupportedLanguage
}

export function BookingSummaryButton({ profile, language }: BookingSummaryButtonProps) {
  const copy = bookingCopy[language]
  const summaryId = useId()
  const [status, setStatus] = useState<"idle" | "copying" | "copied" | "error">("idle")
  const [manualSummary, setManualSummary] = useState("")

  async function copySummary() {
    const profileUrl = getPublicProfileUrl(profile.id, window.location.href)
    const summary = getBookingSummary(profile, language, profileUrl)
    setStatus("copying")
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable")
      await navigator.clipboard.writeText(summary)
      setStatus("copied")
    } catch {
      setManualSummary(summary)
      setStatus("error")
    }
  }

  return (
    <div className={status === "error" ? "w-full space-y-2" : "min-w-0"}>
      <Button variant="outline" className="max-w-full text-sm" title={copy.description} disabled={status === "copying"} onClick={() => void copySummary()}>
        {status === "copied" ? <Check className="size-4 shrink-0" /> : <Copy className="size-4 shrink-0" />}
        {status === "copying" ? copy.copying : status === "copied" ? copy.copied : copy.copy}
      </Button>
      <span role="status" className="sr-only">{status === "copied" ? copy.copied : ""}</span>
      {status === "error" && (
        <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
          <Notice tone="danger">{copy.error}</Notice>
          <label htmlFor={summaryId} className="block text-sm font-semibold">{copy.summary}</label>
          <textarea id={summaryId} readOnly dir="auto" rows={8} value={manualSummary} onFocus={(event) => event.currentTarget.select()} className="w-full rounded-xl border border-border bg-card p-3 text-sm leading-6" />
        </div>
      )}
    </div>
  )
}
