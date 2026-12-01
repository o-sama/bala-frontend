import { normalizeSelection } from "@/features/profile/medicine-selection"
import type { LocalizedProfileText, PublicProfile } from "@/features/profile/profile-data"
import type { LocalizedText, Person } from "./owner-types"

/** Whole years between an ISO birth date and `today`, in the local calendar. 29 Feb counts as passed on 1 Mar. */
export function ageOn(dateOfBirth: string, today: Date): number {
  const [year, month, day] = dateOfBirth.split("-").map(Number)
  let age = today.getFullYear() - year
  const todayMonth = today.getMonth() + 1
  const todayDay = today.getDate()
  if (todayMonth < month || (todayMonth === month && todayDay < day)) age -= 1
  return age
}

function toLocalized(text: LocalizedText | undefined): LocalizedProfileText | undefined {
  if (!text) return undefined
  const entries = Object.entries(text.values).filter(([, value]) => value?.trim())
  return entries.length ? Object.fromEntries(entries) : undefined
}

function birthOf(person: Person, today: Date): PublicProfile["birth"] {
  if (!person.dateOfBirth || person.visibility.birthDisplay === "hidden") return undefined
  // "age" must never carry the date itself: the public projection is what the API will expose.
  if (person.visibility.birthDisplay === "age") return { display: "age", age: ageOn(person.dateOfBirth, today) }
  return { display: "date", date: person.dateOfBirth }
}

function emergencyOf(person: Person): PublicProfile["emergencyInfo"] {
  const source = person.profile.emergencyInfo
  const visibility = person.visibility
  const location = visibility.showEpinephrineLocation ? source.epinephrineLocation : undefined
  const info = {
    carriesEpinephrine: source.carriesEpinephrine || undefined,
    epinephrineLocation: location ? location.values[location.original] : undefined,
    epinephrineLocationTranslations: toLocalized(location),
    contactName: visibility.showContactName ? source.contactName : undefined,
    contactPhone: visibility.showContactPhone ? source.contactPhone : undefined,
    actionPlanUrl: visibility.showCarePlan ? source.actionPlanUrl : undefined,
  }
  const defined = Object.fromEntries(Object.entries(info).filter(([, value]) => value !== undefined && value !== ""))
  return Object.keys(defined).length ? defined : undefined
}

/** What a scanner sees: the person's profile with visibility applied. Mirrors GET /v1/bands/{id}/profile. */
export function toPublicProfile(person: Person, today: Date): PublicProfile {
  const { profile } = person
  const medicines = normalizeSelection(profile.medicineAllergies)
  return {
    id: person.id,
    firstName: person.firstName,
    fullName: person.visibility.nameDisplay === "first" ? person.firstName : person.fullName,
    updatedAt: person.updatedAt.slice(0, 10),
    selectedFoodIds: profile.selectedFoodIds,
    customFoodAllergies: profile.customFoodAllergies.map((allergy) => ({ id: allergy.id, name: toLocalized(allergy.name) ?? {} })),
    sensitivityIds: profile.sensitivityIds,
    medicineAllergies: {
      classIds: medicines.classIds,
      drugIds: medicines.drugIds,
      custom: medicines.custom.map((entry) => ({ id: entry.id, name: toLocalized(entry.name) ?? {} })),
      details: Object.fromEntries(Object.entries(medicines.details).map(([key, details]) => [key, { reaction: toLocalized(details.reaction), notes: toLocalized(details.notes) }])),
    },
    dietaryConditionIds: profile.dietaryConditionIds,
    emergencyInfo: emergencyOf(person),
    birth: birthOf(person, today),
  }
}
