import { useId, useState } from "react"
import { Plus, X } from "lucide-react"

import { Notice } from "@/components/bala/notice"
import { Button } from "@/components/ui/button"
import { medicineClasses, type MedicineClassId } from "@/features/profile/medicine-catalogue"
import { medicineCopy } from "@/features/profile/medicine-copy"
import { normalizeSelection, selectionEntries, type MedicineEntry } from "@/features/profile/medicine-selection"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { ownerCopy } from "../../owner-copy"
import type { LocalizedText, OwnerProfileContent } from "../../owner-types"
import { SectionEditor } from "../section-editor"
import { TranslatableField } from "../translatable-field"
import type { EditorProps } from "./editor-props"
import { MedicineClassList } from "./medicine-class-list"
import { useDraft } from "./use-draft"

const MAX_CUSTOM_NAME = 80
type MedicineDraft = OwnerProfileContent["medicineAllergies"]

/** Joins owner text per language, so selecting a whole class keeps what was written for its drugs. */
function mergeText(texts: (LocalizedText | undefined)[]): LocalizedText | undefined {
  const present = texts.filter((text): text is LocalizedText => Boolean(text && Object.values(text.values).some((value) => value?.trim())))
  if (present.length === 0) return undefined
  const languages = [...new Set(present.flatMap((text) => Object.keys(text.values)))] as LocalizedText["original"][]
  const values = Object.fromEntries(languages.map((code) => [code, present.map((text) => text.values[code]?.trim()).filter(Boolean).join("; ")]))
  return { original: present[0].original, values }
}

/** Selecting a whole class: its drugs' reactions and notes move onto the class instead of being dropped. */
function selectWholeClass(draft: MedicineDraft, classId: MedicineClassId): MedicineDraft {
  const members = medicineClasses.find((entry) => entry.id === classId)?.memberIds ?? []
  const sources = [draft.details[classId], ...members.map((drug) => draft.details[drug])]
  const merged = { reaction: mergeText(sources.map((source) => source?.reaction)), notes: mergeText(sources.map((source) => source?.notes)) }
  return { ...draft, classIds: [...draft.classIds.filter((entry) => entry !== classId), classId], details: { ...draft.details, [classId]: merged } }
}

function entryName(entry: MedicineEntry<LocalizedText>, language: SupportedLanguage) {
  const names = medicineCopy[language]
  if (entry.kind === "class") return names.wholeClass(names.classes[entry.id])
  if (entry.kind === "drug") return names.drugs[entry.id]
  return entry.name.values[entry.name.original] ?? ""
}

export function MedicinesEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language]
  const names = medicineCopy[language]
  const locale = translations[language].locale
  const id = useId()
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<MedicineDraft>(person, "medicines", () => person.profile.medicineAllergies)
  const [customName, setCustomName] = useState("")
  const [customError, setCustomError] = useState<string | null>(null)

  const toggle = <T,>(list: T[], value: T, on: boolean) => (on ? [...list.filter((entry) => entry !== value), value] : list.filter((entry) => entry !== value))

  function addCustom() {
    const name = customName.trim().replace(/\s+/g, " ")
    if (!name || name.length > MAX_CUSTOM_NAME) { setCustomError(names.editor.customLength); return }
    const existing = [
      ...medicineClasses.flatMap((entry) => [names.classes[entry.id], ...entry.memberIds.map((drug) => names.drugs[drug])]),
      ...draft.custom.flatMap((entry) => Object.values(entry.name.values)),
    ]
    if (existing.some((entry) => entry?.toLocaleLowerCase(locale) === name.toLocaleLowerCase(locale))) { setCustomError(names.editor.customExists); return }
    setDraft({ ...draft, custom: [...draft.custom, { id: crypto.randomUUID(), name: { original: language, values: { [language]: name } } }] })
    setCustomName("")
    setCustomError(null)
  }

  const setDetail = (key: string, field: "reaction" | "notes", value: LocalizedText | undefined) =>
    setDraft({ ...draft, details: { ...draft.details, [key]: { ...draft.details[key], [field]: value } } })

  return (
    <SectionEditor personId={person.id} title={copy.sections.medicines} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved}
      onSave={() => save({ medicineAllergies: normalizeSelection(draft) })}>
      <p className="text-sm text-muted-foreground">{translations[language].medicineAllergyExplanation}</p>
      <MedicineClassList language={language} classIds={draft.classIds} drugIds={draft.drugIds}
        onToggleClass={(classId, on) => setDraft(on ? selectWholeClass(draft, classId) : { ...draft, classIds: toggle(draft.classIds, classId, false) })}
        onToggleDrug={(drug, on) => setDraft({ ...draft, drugIds: toggle(draft.drugIds, drug, on) })} />
      <section className="space-y-3" aria-labelledby={`${id}-custom`}>
        <h2 id={`${id}-custom`} className="font-semibold">{names.editor.otherMedicines}</h2>
        {draft.custom.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {draft.custom.map((entry) => {
              const name = entry.name.values[entry.name.original] ?? ""
              return (
                <li key={entry.id} className="inline-flex items-center gap-1 rounded-full bg-selected py-0.5 ps-3 pe-0.5 text-sm font-medium text-primary">
                  <span dir="auto">{name}</span>
                  <Button type="button" variant="ghost" size="icon" className="size-8 rounded-full" aria-label={names.editor.remove(name)}
                    onClick={() => setDraft({ ...draft, custom: draft.custom.filter((candidate) => candidate.id !== entry.id) })}>
                    <X aria-hidden="true" className="size-3.5" />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}-custom-name`} className="sr-only">{names.editor.customLabel}</label>
            <input id={`${id}-custom-name`} className="review-input" placeholder={names.editor.customLabel} value={customName} maxLength={MAX_CUSTOM_NAME}
              onChange={(event) => setCustomName(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustom() } }} />
          </div>
          <Button type="button" variant="outline" onClick={addCustom}><Plus aria-hidden="true" className="size-4" />{names.editor.addCustom}</Button>
        </div>
        {customError && <Notice tone="danger">{customError}</Notice>}
      </section>
      {selectionEntries(draft).map((entry) => {
        const details = draft.details[entry.id] ?? {}
        return (
          <fieldset key={entry.id} className="space-y-4 border-s-2 border-border ps-4">
            <legend className="mb-2 font-semibold" dir="auto">{entryName(entry, language)}</legend>
            <TranslatableField label={copy.medicines.reaction} uiLanguage={language} value={details.reaction} onChange={(reaction) => setDetail(entry.id, "reaction", reaction)} />
            <TranslatableField label={copy.medicines.notes} uiLanguage={language} value={details.notes} onChange={(notes) => setDetail(entry.id, "notes", notes)} />
          </fieldset>
        )
      })}
    </SectionEditor>
  )
}
