import { foods, familyOrder, type FoodId } from "@/features/profile/food-catalogue"
import { isEmptySelection, type MedicineSelection } from "@/features/profile/medicine-selection"
export { foods, familyOrder, type Food, type FoodId, type AllergenFamilyId } from "@/features/profile/food-catalogue"

export type SensitivityId = "lactose"
export type DietaryConditionId = "celiac"
export type ProfileLanguage = "en" | "fr" | "es" | "ar" | "tr"

export type LocalizedProfileText = Partial<Record<ProfileLanguage, string>>

export interface MedicineAllergyDetails {
  reaction?: LocalizedProfileText
  notes?: LocalizedProfileText
}

export interface CustomFoodAllergy {
  id: string
  name: LocalizedProfileText
}

export interface PublicProfile {
  id: string
  firstName: string
  fullName: string
  updatedAt: string
  selectedFoodIds: FoodId[]
  customFoodAllergies?: CustomFoodAllergy[]
  sensitivityIds: SensitivityId[]
  /** Whole classes, specific drugs and custom medicines, with reaction and notes per entry. */
  medicineAllergies?: MedicineSelection<LocalizedProfileText>
  dietaryConditionIds: DietaryConditionId[]
  emergencyInfo?: EmergencyInfo
  /** Opt-in. "age" carries only the age so the date of birth is never exposed when not chosen. */
  birth?: { display: "age"; age: number } | { display: "date"; date: string }
}

export interface EmergencyInfo {
  carriesEpinephrine?: boolean
  epinephrineLocation?: string
  epinephrineLocationTranslations?: Partial<Record<ProfileLanguage, string>>
  contactName?: string
  contactPhone?: string
  actionPlanUrl?: string
}

export interface Sensitivity {
  id: SensitivityId
}

export interface DietaryCondition {
  id: DietaryConditionId
}

export const demoProfile: PublicProfile = {
  id: "alex-demo",
  firstName: "Alex",
  fullName: "Alex Morgan",
  updatedAt: "2026-11-11",
  selectedFoodIds: ["walnut", "cashew", "peanut", "soy", "cow-milk", "chicken-egg", "salmon", "shrimp", "clam", "sesame", "wheat", "mustard"],
  customFoodAllergies: [{ id: "kiwi", name: { en: "Kiwi", fr: "Kiwi", es: "Kiwi", ar: "الكيوي", tr: "Kivi" } }],
  sensitivityIds: ["lactose"],
  medicineAllergies: {
    classIds: ["penicillins"],
    drugIds: [],
    custom: [],
    details: {
    penicillins: {
      reaction: {
        en: "Hives and itching", fr: "Urticaire et démangeaisons", es: "Urticaria y picazón",
        ar: "الشَّرَى وَالحَكَّة", tr: "Kurdeşen ve kaşıntı",
      },
      notes: {
        en: "Reaction reported in childhood. These are fictional demo details.",
        fr: "Réaction signalée pendant l’enfance. Informations fictives de démonstration.",
        es: "Reacción notificada en la infancia. Datos ficticios de demostración.",
        ar: "أُبْلِغَ عَنْ رَدِّ الفِعْلِ فِي الطُّفُولَة. هَذِهِ تَفَاصِيلُ خَيَالِيَّةٌ لِلْعَرْض.",
        tr: "Çocuklukta bildirilen reaksiyon. Bunlar kurgusal demo bilgileridir.",
      },
    },
    },
  },
  dietaryConditionIds: ["celiac"],
  emergencyInfo: {
    carriesEpinephrine: true,
    epinephrineLocation: "Front pocket of backpack",
    epinephrineLocationTranslations: {
      en: "Front pocket of backpack",
      fr: "Poche avant du sac à dos",
      es: "Bolsillo delantero de la mochila",
      ar: "الجَيْبُ الأَمَامِيُّ لِحَقِيبَةِ الظَّهْر",
      tr: "Sırt çantasının ön cebi",
    },
    contactName: "Jamie Morgan",
    contactPhone: "+1 416-555-0142",
    actionPlanUrl: "./alex-demo-emergency-plan.html",
  },
}

export const taliaProfile: PublicProfile = {
  id: "talia",
  firstName: "Talia",
  fullName: "Talia",
  updatedAt: "2026-10-22",
  selectedFoodIds: ["walnut", "almond", "pecan", "brazil-nut", "macadamia-nut"],
  sensitivityIds: [],
  dietaryConditionIds: [],
}

const profiles: Record<string, PublicProfile> = {
  [demoProfile.id]: demoProfile,
  [taliaProfile.id]: taliaProfile,
}

export const sensitivities: Sensitivity[] = [{ id: "lactose" }]
export const dietaryConditions: DietaryCondition[] = [{ id: "celiac" }]

export function groupSelectedFoods(selectedFoodIds: FoodId[]) {
  return familyOrder
    .map((familyId) => ({
      familyId,
      foods: foods.filter((food) => food.familyId === familyId && selectedFoodIds.includes(food.id)),
    }))
    .filter((group) => group.foods.length > 0)
}

export function getSelectedSensitivities(sensitivityIds: SensitivityId[]) {
  return sensitivities.filter((sensitivity) => sensitivityIds.includes(sensitivity.id))
}

export function hasMedicineAllergies(profile: PublicProfile) {
  return !isEmptySelection(profile.medicineAllergies)
}

export function getSelectedDietaryConditions(dietaryConditionIds: DietaryConditionId[]) {
  return dietaryConditions.filter((dietaryCondition) => dietaryConditionIds.includes(dietaryCondition.id))
}

export function getProfileById(profileId: string) {
  return profiles[profileId]
}
