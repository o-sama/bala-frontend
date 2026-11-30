import { useId, useState } from "react"
import { Plus, Search, X } from "lucide-react"

import { Notice } from "@/components/bala/notice"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { FoodCheckboxRow } from "@/features/profile/food-checkbox-row"
import { familyOrder, foods, type FoodId } from "@/features/profile/profile-data"
import { translations } from "@/features/profile/translations"
import { ownerCopy } from "../../owner-copy"
import type { OwnerProfileContent } from "../../owner-types"
import { SectionEditor } from "../section-editor"
import type { EditorProps } from "./editor-props"
import { useDraft } from "./use-draft"

const MAX_CUSTOM_NAME = 80
type FoodsDraft = Pick<OwnerProfileContent, "selectedFoodIds" | "customFoodAllergies">

export function FoodsEditor({ person, language, canEdit }: EditorProps) {
  const copy = ownerCopy[language]
  const catalogue = translations[language]
  const id = useId()
  const { draft, setDraft, dirty, neverSaved, save } = useDraft<FoodsDraft>(person, "foods", () => ({
    selectedFoodIds: person.profile.selectedFoodIds,
    customFoodAllergies: person.profile.customFoodAllergies,
  }))
  const [query, setQuery] = useState("")
  const [customName, setCustomName] = useState("")
  const [customError, setCustomError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string[]>(() => familyOrder.filter((family) => foods.some((food) => food.familyId === family && person.profile.selectedFoodIds.includes(food.id))))

  const search = query.trim().toLocaleLowerCase(catalogue.locale)
  const groups = familyOrder
    .map((familyId) => ({ familyId, foods: foods.filter((food) => food.familyId === familyId && (!search || catalogue.foods[food.id].toLocaleLowerCase(catalogue.locale).includes(search))) }))
    .filter((group) => group.foods.length > 0)

  function toggleFood(foodId: FoodId, checked: boolean) {
    const others = draft.selectedFoodIds.filter((entry) => entry !== foodId)
    setDraft({ ...draft, selectedFoodIds: checked ? [...others, foodId] : others })
  }

  function addCustom() {
    const name = customName.trim().replace(/\s+/g, " ")
    if (!name || name.length > MAX_CUSTOM_NAME) { setCustomError(copy.foods.customLength); return }
    const existing = [
      ...draft.customFoodAllergies.flatMap((allergy) => Object.values(allergy.name.values)),
      ...draft.selectedFoodIds.map((foodId) => catalogue.foods[foodId]),
    ]
    if (existing.some((entry) => entry?.toLocaleLowerCase(catalogue.locale) === name.toLocaleLowerCase(catalogue.locale))) { setCustomError(copy.foods.customExists); return }
    setDraft({ ...draft, customFoodAllergies: [...draft.customFoodAllergies, { id: crypto.randomUUID(), name: { original: language, values: { [language]: name } } }] })
    setCustomName("")
    setCustomError(null)
  }

  return (
    <SectionEditor personId={person.id} title={copy.sections.foods} language={language} canEdit={canEdit} dirty={dirty} allowUnchangedSave={neverSaved}
      onSave={() => save(draft)}>
      <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 focus-within:ring-2 focus-within:ring-ring">
        <Search aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="sr-only">{copy.foods.search}</span>
        <input type="search" value={query} placeholder={copy.foods.search} className="min-w-0 grow bg-transparent py-2 text-sm outline-none" onChange={(event) => setQuery(event.target.value)} />
      </label>
      {groups.length === 0 ? <Notice>{copy.foods.noMatches}</Notice> : (
        <Accordion multiple value={search ? groups.map((group) => group.familyId) : expanded} onValueChange={(value) => setExpanded(value as string[])}>
          {groups.map((group) => {
            const selectedCount = group.foods.filter((food) => draft.selectedFoodIds.includes(food.id)).length
            return (
              <AccordionItem key={group.familyId} value={group.familyId}>
                <AccordionTrigger>
                  <span className="flex flex-1 items-center gap-2">{catalogue.families[group.familyId]}{selectedCount > 0 && <span className="text-xs font-medium text-primary">({selectedCount})</span>}</span>
                </AccordionTrigger>
                <AccordionContent className="space-y-1">
                  {group.foods.map((food) => (
                    <FoodCheckboxRow key={food.id} foodId={food.id} language={language} checked={draft.selectedFoodIds.includes(food.id)} onCheckedChange={toggleFood} />
                  ))}
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      )}
      <section className="space-y-3" aria-labelledby={`${id}-custom`}>
        <h2 id={`${id}-custom`} className="font-semibold">{copy.foods.customHeading}</h2>
        {draft.customFoodAllergies.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {draft.customFoodAllergies.map((allergy) => {
              const name = allergy.name.values[allergy.name.original] ?? ""
              return (
                <li key={allergy.id} className="inline-flex items-center gap-1 rounded-full bg-selected py-0.5 ps-3 pe-0.5 text-sm font-medium text-primary">
                  <span dir="auto">{name}</span>
                  <Button type="button" variant="ghost" size="icon" className="size-8 rounded-full" aria-label={copy.foods.remove(name)}
                    onClick={() => setDraft({ ...draft, customFoodAllergies: draft.customFoodAllergies.filter((entry) => entry.id !== allergy.id) })}>
                    <X aria-hidden="true" className="size-3.5" />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}-custom-name`} className="sr-only">{copy.foods.customLabel}</label>
            <input id={`${id}-custom-name`} className="review-input" placeholder={copy.foods.customLabel} value={customName} maxLength={MAX_CUSTOM_NAME}
              onChange={(event) => setCustomName(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustom() } }} />
          </div>
          <Button type="button" variant="outline" onClick={addCustom}><Plus aria-hidden="true" className="size-4" />{copy.foods.addCustom}</Button>
        </div>
        {customError && <Notice tone="danger">{customError}</Notice>}
      </section>
    </SectionEditor>
  )
}
