import { classOf, isMedicineClassId, isMedicineId, medicineClasses, type MedicineClassId, type MedicineId } from "./medicine-catalogue"

/** One shape for medicine allergies; `T` is owner text (LocalizedText) or public text (LocalizedProfileText). */
export interface MedicineSelection<T> {
  /** Whole classes: the class covers every member drug. */
  classIds: MedicineClassId[]
  /** Specific drugs from classes that are not selected whole. */
  drugIds: MedicineId[]
  custom: { id: string; name: T }[]
  /** Reaction and notes keyed by class id, drug id or custom id. */
  details: Record<string, { reaction?: T; notes?: T }>
}

export type MedicineEntry<T> =
  | { kind: "class"; id: MedicineClassId; memberIds: MedicineId[] }
  | { kind: "drug"; id: MedicineId; classId: MedicineClassId }
  | { kind: "custom"; id: string; name: T }

export function emptyMedicineSelection<T>(): MedicineSelection<T> {
  return { classIds: [], drugIds: [], custom: [], details: {} }
}

const classOrder = new Map(medicineClasses.map((entry, index) => [entry.id, index]))
const drugOrder = new Map(medicineClasses.flatMap((entry) => entry.memberIds).map((drug, index) => [drug, index]))

/**
 * Dedupes, drops ids the catalogue doesn't know (version skew must never break a scan page),
 * lets whole classes absorb their drugs, and keeps details only for selected entries.
 */
export function normalizeSelection<T>(selection: MedicineSelection<T>): MedicineSelection<T> {
  const classIds = [...new Set(selection.classIds)].filter(isMedicineClassId).sort((a, b) => classOrder.get(a)! - classOrder.get(b)!)
  const drugIds = [...new Set(selection.drugIds)].filter(isMedicineId).filter((drug) => !classIds.includes(classOf(drug))).sort((a, b) => drugOrder.get(a)! - drugOrder.get(b)!)
  const selectedKeys = new Set<string>([...classIds, ...drugIds, ...selection.custom.map((entry) => entry.id)])
  const details = Object.fromEntries(Object.entries(selection.details).filter(([key]) => selectedKeys.has(key)))
  return { classIds, drugIds, custom: selection.custom, details }
}

export function isEmptySelection<T>(selection: MedicineSelection<T> | undefined): boolean {
  return !selection || (selection.classIds.length === 0 && selection.drugIds.length === 0 && selection.custom.length === 0)
}

/** Classes, then specific drugs, then custom medicines — the order every view lists them in. */
export function selectionEntries<T>(selection: MedicineSelection<T>): MedicineEntry<T>[] {
  const normalized = normalizeSelection(selection)
  return [
    ...normalized.classIds.map((id) => ({ kind: "class" as const, id, memberIds: medicineClasses.find((entry) => entry.id === id)!.memberIds })),
    ...normalized.drugIds.map((id) => ({ kind: "drug" as const, id, classId: classOf(id) })),
    ...normalized.custom.map((entry) => ({ kind: "custom" as const, id: entry.id, name: entry.name })),
  ]
}
