/**
 * Medicine allergy catalogue: classes with common member drugs.
 * Drug names and pronunciations are unverified until reviewed by a pharmacist or clinician;
 * every entry carries `verified: false` until that review happens.
 */
export const medicineClassIds = [
  "penicillins", "cephalosporins", "sulfonamides", "macrolides", "tetracyclines", "fluoroquinolones",
  "nsaids", "opioids", "local-anaesthetics", "neuromuscular-blockers", "anticonvulsants", "contrast-media",
] as const
export type MedicineClassId = (typeof medicineClassIds)[number]

const members = {
  penicillins: ["penicillin", "amoxicillin", "ampicillin", "amoxicillin-clavulanate", "cloxacillin", "piperacillin-tazobactam"],
  cephalosporins: ["cephalexin", "cefazolin", "cefuroxime", "ceftriaxone", "cefixime"],
  sulfonamides: ["sulfamethoxazole-trimethoprim"],
  macrolides: ["azithromycin", "clarithromycin", "erythromycin"],
  tetracyclines: ["doxycycline", "minocycline", "tetracycline"],
  fluoroquinolones: ["ciprofloxacin", "levofloxacin", "moxifloxacin"],
  nsaids: ["aspirin", "ibuprofen", "naproxen", "diclofenac", "ketorolac", "celecoxib"],
  opioids: ["codeine", "morphine", "tramadol", "oxycodone", "hydromorphone"],
  "local-anaesthetics": ["lidocaine", "bupivacaine", "articaine"],
  "neuromuscular-blockers": ["rocuronium", "succinylcholine"],
  anticonvulsants: ["carbamazepine", "phenytoin", "lamotrigine"],
  "contrast-media": ["iodinated-contrast", "gadolinium-contrast"],
} as const satisfies Record<MedicineClassId, readonly string[]>

export type MedicineId = (typeof members)[MedicineClassId][number]

export interface MedicineClass {
  id: MedicineClassId
  memberIds: MedicineId[]
  verified: boolean
}

export const medicineClasses: MedicineClass[] = medicineClassIds.map((id) => ({ id, memberIds: [...members[id]], verified: false }))

const classByDrug = new Map<MedicineId, MedicineClassId>(medicineClasses.flatMap((entry) => entry.memberIds.map((drug) => [drug, entry.id] as const)))

export function classOf(drugId: MedicineId): MedicineClassId {
  const classId = classByDrug.get(drugId)
  if (!classId) throw new Error(`Unknown medicine: ${drugId}`)
  return classId
}

export function isMedicineClassId(value: string): value is MedicineClassId {
  return (medicineClassIds as readonly string[]).includes(value)
}

export function isMedicineId(value: string): value is MedicineId {
  return classByDrug.has(value as MedicineId)
}
