import { emptyMedicineSelection } from "@/features/profile/medicine-selection"
import { checklistSections, type OwnerProfileContent, type Person, type Relationship, type Visibility } from "./owner-types"

/**
 * Privacy defaults: an adult managing themselves opts in to publishing their own details; someone
 * looking after another person usually wants staff able to reach them. Birth details always start hidden.
 */
export function defaultVisibility(relationship: Relationship): Visibility {
  const caredFor = relationship === "cared-for"
  return {
    nameDisplay: caredFor ? "first" : "full",
    birthDisplay: "hidden",
    showEpinephrineLocation: caredFor,
    showContactName: caredFor,
    showContactPhone: caredFor,
    showCarePlan: false,
  }
}

export function emptyProfileContent(): OwnerProfileContent {
  return {
    selectedFoodIds: [],
    customFoodAllergies: [],
    dietaryConditionIds: [],
    sensitivityIds: [],
    medicineAllergies: emptyMedicineSelection(),
    emergencyInfo: { carriesEpinephrine: false },
  }
}

export function isChecklistComplete(person: Pick<Person, "completedSections">): boolean {
  return checklistSections.every((section) => person.completedSections.includes(section))
}
