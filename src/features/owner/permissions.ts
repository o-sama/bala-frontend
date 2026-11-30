import type { Role } from "./owner-types"

export type Action = "view" | "editContent" | "editVisibility" | "manageBands" | "manageSharing" | "deletePerson"

const minimumRole: Record<Action, Role> = {
  view: "viewer",
  editContent: "editor",
  editVisibility: "editor",
  manageBands: "admin",
  manageSharing: "admin",
  deletePerson: "admin",
}

const rank: Record<Role, number> = { viewer: 0, editor: 1, admin: 2 }

/** The spec's permission table: each action needs at least the listed role. */
export function can(role: Role, action: Action): boolean {
  return rank[role] >= rank[minimumRole[action]]
}
