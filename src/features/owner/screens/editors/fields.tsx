import type { ReactNode } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"

const rowClass = "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5"

/** A labelled checkbox row; the Base UI checkbox is labelled by wrapping. */
export function CheckboxField({ label, checked, onChange, hint, disabled }: { label: string; checked: boolean; onChange: (checked: boolean) => void; hint?: ReactNode; disabled?: boolean }) {
  return (
    <label className={cn(rowClass, disabled && "cursor-default opacity-70")}>
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={(value) => onChange(value === true)} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
    </label>
  )
}

export function RadioField({ name, label, checked, onChange }: { name: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={`${rowClass} has-checked:border-primary has-checked:bg-selected`}>
      <input type="radio" name={name} className="size-4 accent-primary" checked={checked} onChange={onChange} />
      <span className="font-medium">{label}</span>
    </label>
  )
}

export function TextField({ id, label, value, onChange, type = "text", hint, error, maxLength = 200, autoComplete }: {
  id: string; label: string; value: string; onChange: (value: string) => void
  type?: string; hint?: string; error?: string; maxLength?: number; autoComplete?: string
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      <input id={id} type={type} className="review-input" value={value} maxLength={maxLength} autoComplete={autoComplete} aria-invalid={error ? true : undefined} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm font-medium text-alert">{error}</p>}
    </div>
  )
}
