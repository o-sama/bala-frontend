import { useState } from "react"
import { Search } from "lucide-react"

import { Notice } from "@/components/bala/notice"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { medicineClasses, type MedicineClassId, type MedicineId } from "@/features/profile/medicine-catalogue"
import { medicineCopy } from "@/features/profile/medicine-copy"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { CheckboxField } from "./fields"

interface MedicineClassListProps {
  language: SupportedLanguage
  classIds: MedicineClassId[]
  drugIds: MedicineId[]
  onToggleClass: (id: MedicineClassId, checked: boolean) => void
  onToggleDrug: (id: MedicineId, checked: boolean) => void
}

/** Searchable classes; each opens to a whole-class checkbox, then its drugs (locked on while the class is selected). */
export function MedicineClassList({ language, classIds, drugIds, onToggleClass, onToggleDrug }: MedicineClassListProps) {
  const names = medicineCopy[language]
  const locale = translations[language].locale
  const [query, setQuery] = useState("")
  const [expanded, setExpanded] = useState<string[]>(() =>
    medicineClasses.filter((entry) => classIds.includes(entry.id) || entry.memberIds.some((drug) => drugIds.includes(drug))).map((entry) => entry.id))

  const search = query.trim().toLocaleLowerCase(locale)
  const matches = (text: string) => text.toLocaleLowerCase(locale).includes(search)
  const groups = medicineClasses
    .map((entry) => ({ ...entry, memberIds: !search || matches(names.classes[entry.id]) ? entry.memberIds : entry.memberIds.filter((drug) => matches(names.drugs[drug])) }))
    .filter((entry) => entry.memberIds.length > 0)

  return (
    <>
      <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 focus-within:ring-2 focus-within:ring-ring">
        <Search aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="sr-only">{names.editor.search}</span>
        <input type="search" value={query} placeholder={names.editor.search} className="min-w-0 grow bg-transparent py-2 text-sm outline-none" onChange={(event) => setQuery(event.target.value)} />
      </label>
      {groups.length === 0 ? <Notice>{names.editor.noMatches}</Notice> : (
        <Accordion multiple value={search ? groups.map((group) => group.id) : expanded} onValueChange={(value) => setExpanded(value as string[])}>
          {groups.map((group) => {
            const wholeClass = classIds.includes(group.id)
            const selectedCount = wholeClass ? group.memberIds.length : group.memberIds.filter((drug) => drugIds.includes(drug)).length
            return (
              <AccordionItem key={group.id} value={group.id}>
                <AccordionTrigger>
                  <span className="flex flex-1 items-center gap-2">{names.classes[group.id]}{selectedCount > 0 && <span className="text-xs font-medium text-primary">({selectedCount})</span>}</span>
                </AccordionTrigger>
                <AccordionContent className="space-y-1">
                  <CheckboxField label={names.wholeClass(names.classes[group.id])} checked={wholeClass} onChange={(on) => onToggleClass(group.id, on)} />
                  {group.memberIds.map((drug) => (
                    <CheckboxField key={drug} label={names.drugs[drug]} checked={wholeClass || drugIds.includes(drug)} disabled={wholeClass} onChange={(on) => onToggleDrug(drug, on)} />
                  ))}
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      )}
    </>
  )
}
