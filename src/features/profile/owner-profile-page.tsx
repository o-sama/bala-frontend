import { ArrowLeft, ArrowUpRight, Plus, Search, X } from "lucide-react"
import { useState } from "react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { AppHeader } from "@/features/profile/app-header"
import { FoodCheckboxRow } from "@/features/profile/food-checkbox-row"
import { foods, familyOrder, type FoodId, type CustomFoodAllergy } from "@/features/profile/profile-data"
import { translations } from "@/features/profile/translations"

interface OwnerProfilePageProps {
  selectedFoodIds: FoodId[]
  customFoodAllergies: CustomFoodAllergy[]
  onSelectedFoodIdsChange: (foodIds: FoodId[]) => void
  onCustomFoodAllergiesChange: (allergies: CustomFoodAllergy[]) => void
  onPreview: () => void
}

const maxCustomNameLength = 80

export function OwnerProfilePage({ selectedFoodIds, customFoodAllergies, onSelectedFoodIdsChange, onCustomFoodAllergiesChange, onPreview }: OwnerProfilePageProps) {
  const [query, setQuery] = useState("")
  const [expandedFamilies, setExpandedFamilies] = useState(["tree-nuts", "legumes"])
  const [customName, setCustomName] = useState("")
  const [customError, setCustomError] = useState("")
  const search = query.trim().toLowerCase()
  const groups = familyOrder.map((familyId) => ({
    familyId,
    foods: foods.filter((food) => food.familyId === familyId && (!search || translations.en.foods[food.id].toLowerCase().includes(search) || food.id.includes(search))),
  })).filter((group) => group.foods.length > 0)

  function updateSelection(foodId: FoodId, checked: boolean) {
    const otherSelections = selectedFoodIds.filter((id) => id !== foodId)
    onSelectedFoodIdsChange(checked ? [...otherSelections, foodId] : otherSelections)
  }

  function addCustomAllergy() {
    const name = customName.trim().replace(/\s+/g, " ")
    if (!name || name.length > maxCustomNameLength) {
      setCustomError(`Enter a food name of 1–${maxCustomNameLength} characters.`)
      return
    }
    const existingNames = [...customFoodAllergies.flatMap((allergy) => Object.values(allergy.name)), ...selectedFoodIds.map((id) => translations.en.foods[id])]
    if (existingNames.some((existing) => existing?.toLowerCase() === name.toLowerCase())) {
      setCustomError("This food is already selected.")
      return
    }
    onCustomFoodAllergiesChange([...customFoodAllergies, { id: window.crypto.randomUUID(), name: { en: name } }])
    setCustomName("")
    setCustomError("")
  }

  return (
    <main className="phone-panel space-y-5" aria-labelledby="owner-heading">
      <AppHeader trailingText="Profile setup" />
      <Button variant="ghost" onClick={onPreview}><ArrowLeft className="size-4" /> Profile settings</Button>
      <section className="space-y-3">
        <p className="eyebrow">Your food allergies</p>
        <h1 id="owner-heading" className="text-3xl font-bold tracking-tight">Choose each food.</h1>
        <p className="leading-6 text-muted-foreground">Select only the foods you need to avoid. Selecting one food does not select the rest of its family.</p>
      </section>
      <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-ring">
        <Search className="size-4 text-muted-foreground" /><span className="sr-only">Search foods</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search foods" className="min-w-0 grow bg-transparent text-sm outline-none" />
      </label>
      <Accordion type="multiple" value={search ? groups.map((group) => group.familyId) : expandedFamilies} onValueChange={setExpandedFamilies}>
        {groups.map((group) => (
          <AccordionItem key={group.familyId} value={group.familyId}>
            <AccordionTrigger>
              <span>{translations.en.families[group.familyId]} · {foods.filter((food) => food.familyId === group.familyId && selectedFoodIds.includes(food.id)).length} selected</span>
            </AccordionTrigger>
            <AccordionContent>
              {group.foods.map((food) => <FoodCheckboxRow key={food.id} foodId={food.id} checked={selectedFoodIds.includes(food.id)} onCheckedChange={updateSelection} />)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      {groups.length === 0 && <p className="rounded-xl bg-muted p-4 text-sm">No matching foods. You can add a custom food below.</p>}
      <section className="space-y-3 rounded-2xl border border-border p-4" aria-labelledby="custom-food-heading">
        <h2 id="custom-food-heading" className="text-lg font-bold">Other food allergies</h2>
        <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); addCustomAllergy() }}>
          <label className="grow"><span className="sr-only">Custom food name</span><input maxLength={maxCustomNameLength} value={customName} onChange={(event) => { setCustomName(event.target.value); setCustomError("") }} placeholder="Food name" className="min-h-11 w-full rounded-xl border border-border px-3" /></label>
          <Button type="submit" variant="outline"><Plus className="size-4" /> Add food</Button>
        </form>
        {customError && <p role="alert" className="text-sm text-alert">{customError}</p>}
        <ul className="space-y-2">
          {customFoodAllergies.map((allergy) => (
            <li key={allergy.id} className="flex items-center justify-between gap-3">
              <span>{allergy.name.en ?? Object.values(allergy.name)[0]}</span>
              <Button variant="ghost" aria-label={`Remove ${allergy.name.en ?? "food"}`} onClick={() => onCustomFoodAllergiesChange(customFoodAllergies.filter((item) => item.id !== allergy.id))}><X className="size-4" /></Button>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-xs leading-5 text-muted-foreground">Wheat allergy, celiac disease, and lactose sensitivity are separate needs. Only explicitly selected foods appear as allergies.</p>
      <Button size="lg" className="w-full justify-between" onClick={onPreview}>Preview allergy card <ArrowUpRight className="size-5" /></Button>
    </main>
  )
}
