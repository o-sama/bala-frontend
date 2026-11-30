import { useState, type FormEvent, type ReactNode } from "react"
import { ArrowLeft } from "lucide-react"

import { Notice } from "@/components/bala/notice"
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button-variants"
import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiError } from "../owner-api"
import { ownerCopy } from "../owner-copy"
import { buildOwnerHash } from "../owner-routes"
import { useUnsavedGuard } from "../use-unsaved-guard"

interface SectionEditorProps {
  personId: string
  title: string
  language: SupportedLanguage
  canEdit: boolean
  /** True when the fields differ from what is saved (drives the unsaved-changes warning). */
  dirty: boolean
  /** Allow saving without changes, e.g. confirming "none" for a section never saved before. */
  allowUnchangedSave?: boolean
  /** Resolve to false when field validation failed: stay on the editor without a save error. */
  onSave: () => Promise<void | false>
  children: ReactNode
}

/** Shared shell for every section editor: explicit Save/Cancel, read-only for viewers, unsaved-changes guard. */
export function SectionEditor({ personId, title, language, canEdit, dirty, allowUnchangedSave = false, onSave, children }: SectionEditorProps) {
  const copy = ownerCopy[language]
  const profileHash = buildOwnerHash({ name: "person", personId })
  const guard = useUnsavedGuard(canEdit && dirty)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if ((!dirty && !allowUnchangedSave) || saving) return
    setSaving(true)
    setError(null)
    try {
      if ((await onSave()) === false) {
        setSaving(false)
        return
      }
      guard.leave(profileHash)
    } catch (cause) {
      console.error("Bala could not save the section.", cause)
      setError(cause instanceof OwnerApiError ? copy.errors[cause.code] : copy.errors.saveFailed)
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <a href={profileHash} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ms-3" })}>
        <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />{copy.backToProfile}
      </a>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {canEdit ? (
        <form onSubmit={(event) => { void submit(event) }} className="space-y-5">
          <fieldset disabled={saving} className="min-w-0 space-y-5">{children}</fieldset>
          {error && <Notice tone="danger" emphasis="soft">{error}</Notice>}
          <div className="flex flex-wrap gap-2 border-t border-border pt-5">
            <a href={profileHash} className={buttonVariants({ variant: "outline", size: "lg" })}>{copy.cancel}</a>
            <Button type="submit" size="lg" className="flex-1 sm:flex-none" disabled={(!dirty && !allowUnchangedSave) || saving}>{saving ? copy.saving : copy.save}</Button>
          </div>
        </form>
      ) : (
        // Viewers see every detail, including non-public ones, but cannot change anything.
        <div className="space-y-5">
          <Notice emphasis="soft" role="note">{copy.readOnly}</Notice>
          <fieldset disabled className="min-w-0 space-y-5">{children}</fieldset>
        </div>
      )}
      <AlertDialog open={guard.confirmOpen} onOpenChange={(open) => { if (!open) guard.cancel() }}>
        <AlertDialogContent>
          <div className="space-y-1.5">
            <AlertDialogTitle>{copy.unsavedTitle}</AlertDialogTitle>
            <AlertDialogDescription>{copy.unsavedBody}</AlertDialogDescription>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialogClose className={buttonVariants({ variant: "outline" })}>{copy.keepEditing}</AlertDialogClose>
            <Button className="bg-alert-strong text-white hover:bg-alert-strong/90" onClick={guard.confirm}>{copy.discardChanges}</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
