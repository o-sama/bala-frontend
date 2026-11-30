import type { DietaryConditionId, FoodId, MedicineAllergyId, ProfileLanguage, SensitivityId } from "@/features/profile/profile-data"

/** Per-person permission stored on the account↔person membership; never encoded in routes. */
export type Role = "viewer" | "editor" | "admin"
export type Relationship = "self" | "cared-for"

/** Owner-written free text: the language it was written in plus any translations. */
export interface LocalizedText {
  original: ProfileLanguage
  values: Partial<Record<ProfileLanguage, string>>
}

export type SectionId = "details" | "foods" | "strict-needs" | "sensitivities" | "medicines" | "emergency" | "visibility"

/** The "Getting started" checklist, in order. Personal details and visibility are not part of it. */
export const checklistSections: SectionId[] = ["foods", "strict-needs", "sensitivities", "medicines", "emergency"]

export interface OwnerEmergencyInfo {
  carriesEpinephrine: boolean
  epinephrineLocation?: LocalizedText
  contactName?: string
  contactPhone?: string
  actionPlanUrl?: string
}

export interface OwnerProfileContent {
  selectedFoodIds: FoodId[]
  customFoodAllergies: { id: string; name: LocalizedText }[]
  dietaryConditionIds: DietaryConditionId[]
  sensitivityIds: SensitivityId[]
  medicineAllergyIds: MedicineAllergyId[]
  medicineAllergyDetails: Partial<Record<MedicineAllergyId, { reaction?: LocalizedText; notes?: LocalizedText }>>
  emergencyInfo: OwnerEmergencyInfo
}

export interface Visibility {
  nameDisplay: "full" | "first"
  /** Ignored when no date of birth is recorded. */
  birthDisplay: "hidden" | "age" | "date"
  showEpinephrineLocation: boolean
  showContactName: boolean
  showContactPhone: boolean
  showCarePlan: boolean
}

/** Mirrors GET /v1/me/profiles/{id}: everything a manager may see, including non-public details. */
export interface Person {
  id: string
  fullName: string
  firstName: string
  relationship: Relationship
  /** ISO date (YYYY-MM-DD); opt-in and private unless shown via visibility.birthDisplay. */
  dateOfBirth?: string
  myRole: Role
  /** True only for the signed-in account's own ("Me") profile; drives whether "Me" can be added again. */
  isSelf: boolean
  profile: OwnerProfileContent
  visibility: Visibility
  completedSections: SectionId[]
  updatedAt: string
  /** Optimistic concurrency for later API PUTs. */
  version: number
}

export interface Band {
  id: string
  personId: string
  status: "active" | "disabled"
  claimedAt: string
}

export interface Member {
  accountId: string
  name: string
  /** Empty unless the requesting account is an admin of the person. */
  email: string
  role: Role
}

export interface Invite {
  id: string
  email: string
  access: { personId: string; role: Role }[]
  status: "pending"
}
