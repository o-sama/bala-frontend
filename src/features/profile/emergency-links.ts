export const EMERGENCY_HEADING_ID = "emergency-heading"

/** Builds a dialable tel: URI; spaces and dashes in a display number are not valid in the URI. */
export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`
}
