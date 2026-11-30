import type { SupportedLanguage } from "@/features/profile/translations"
import { OwnerApiProvider } from "./owner-api-provider"
import { OwnerArea } from "./screens/owner-area"

/** Lazy-loaded entry for the owner area: provider plus routes. */
export function OwnerSection({ language }: { language: SupportedLanguage }) {
  return (
    <OwnerApiProvider>
      <OwnerArea language={language} />
    </OwnerApiProvider>
  )
}
