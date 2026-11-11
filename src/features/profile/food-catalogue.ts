const originalFoods = [
  { id: "walnut", familyId: "tree-nuts" },
  { id: "cashew", familyId: "tree-nuts" },
  { id: "pistachio", familyId: "tree-nuts" },
  { id: "almond", familyId: "tree-nuts" },
  { id: "hazelnut", familyId: "tree-nuts" },
  { id: "pecan", familyId: "tree-nuts" },
  { id: "brazil-nut", familyId: "tree-nuts" },
  { id: "macadamia-nut", familyId: "tree-nuts" },
  { id: "peanut", familyId: "legumes" },
  { id: "soy", familyId: "legumes" },
] as const

export const additionalFoods = [
  { id: "pine-nut", familyId: "tree-nuts" },
  { id: "lupin", familyId: "legumes" },
  { id: "pea", familyId: "legumes" },
  { id: "chickpea", familyId: "legumes" },
  { id: "lentil", familyId: "legumes" },
  { id: "cow-milk", familyId: "milk" },
  { id: "goat-milk", familyId: "milk" },
  { id: "sheep-milk", familyId: "milk" },
  { id: "chicken-egg", familyId: "eggs" },
  { id: "duck-egg", familyId: "eggs" },
  { id: "salmon", familyId: "fish" },
  { id: "tuna", familyId: "fish" },
  { id: "cod", familyId: "fish" },
  { id: "haddock", familyId: "fish" },
  { id: "anchovy", familyId: "fish" },
  { id: "shrimp", familyId: "crustaceans" },
  { id: "crab", familyId: "crustaceans" },
  { id: "lobster", familyId: "crustaceans" },
  { id: "crayfish", familyId: "crustaceans" },
  { id: "mussel", familyId: "molluscs" },
  { id: "clam", familyId: "molluscs" },
  { id: "oyster", familyId: "molluscs" },
  { id: "scallop", familyId: "molluscs" },
  { id: "squid", familyId: "molluscs" },
  { id: "octopus", familyId: "molluscs" },
  { id: "sesame", familyId: "seeds" },
  { id: "sunflower-seed", familyId: "seeds" },
  { id: "poppy-seed", familyId: "seeds" },
  { id: "wheat", familyId: "cereals" },
  { id: "barley", familyId: "cereals" },
  { id: "rye", familyId: "cereals" },
  { id: "oat", familyId: "cereals" },
  { id: "triticale", familyId: "cereals" },
  { id: "mustard", familyId: "mustard" },
] as const

export const foods = [...originalFoods, ...additionalFoods]

export type FoodId = (typeof foods)[number]["id"]
export type AllergenFamilyId = (typeof foods)[number]["familyId"]
export type AdditionalFoodId = (typeof additionalFoods)[number]["id"]
export type AdditionalFamilyId = Exclude<AllergenFamilyId, "tree-nuts" | "legumes">

export interface Food {
  id: FoodId
  familyId: AllergenFamilyId
}

export const familyOrder: AllergenFamilyId[] = ["tree-nuts", "legumes", "milk", "eggs", "fish", "crustaceans", "molluscs", "seeds", "cereals", "mustard"]
