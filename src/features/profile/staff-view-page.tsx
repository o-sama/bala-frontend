import { useState } from "react"
import { ArrowLeft, MessageCircleWarning, Pill, TriangleAlert } from "lucide-react"

import { useLargeText } from "@/app/viewer-preferences"
import type { ProfileSection } from "@/app/use-hash-route"
import { Button } from "@/components/ui/button"
import { BookingSummaryButton } from "@/features/profile/booking-summary-button"
import { CommunicationTools } from "@/features/profile/communication-tools"
import { getCustomFoodAllergies } from "@/features/profile/custom-food-allergies"
import { DemoFallbackNotice } from "@/features/profile/demo-fallback-notice"
import { EmergencyInfoSection } from "@/features/profile/emergency-info-section"
import { EmergencySummary } from "@/features/profile/emergency-summary"
import { ProfileBand } from "@/features/profile/profile-band"
import { BalaWordmark } from "@/components/bala/bala-wordmark"
import { LanguageSelect } from "@/features/profile/language-select"
import { ThemeSelect } from "@/features/profile/theme-select"
import type { ThemePreference } from "@/app/theme"
import {
  getSelectedDietaryConditions,
  getSelectedMedicineAllergies,
  getSelectedSensitivities,
  groupSelectedFoods,
  type PublicProfile,
} from "@/features/profile/profile-data"
import { StaffAllergyBoard } from "@/features/profile/staff-allergy-board"
import { StaffDietaryConditionBoard } from "@/features/profile/staff-dietary-condition-board"
import { StaffMedicineAllergyBoard } from "@/features/profile/staff-medicine-allergy-board"
import { getProfileSpeechText } from "@/features/profile/profile-speech-text"
import { StaffPreparationChecklist } from "@/features/profile/staff-preparation-checklist"
import { StaffSensitivityBoard } from "@/features/profile/staff-sensitivity-board"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { cn } from "@/lib/utils"
import { formatBirth } from "@/features/profile/birth-text"

interface StaffViewPageProps {
  profile: PublicProfile
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
  section?: ProfileSection
  onBack: () => void
  /** True when the link matched no profile and the demo is shown in its place. */
  isDemoFallback?: boolean
  theme?: ThemePreference
  onThemeChange?: (theme: ThemePreference) => void
}

export function StaffViewPage({ profile, language, onLanguageChange, section = "food", onBack, isDemoFallback = false, theme, onThemeChange }: StaffViewPageProps) {
  const [isLargeText, setIsLargeText] = useLargeText()
  const [checkedItems, setCheckedItems] = useState<string[]>([])
  const copy = translations[language]
  const birthText = formatBirth(profile.birth, language)
  const groups = groupSelectedFoods(profile.selectedFoodIds)
  const selectedFoods = groups.flatMap((group) => group.foods)
  const dietaryConditions = getSelectedDietaryConditions(profile.dietaryConditionIds)
  const medicineAllergies = getSelectedMedicineAllergies(profile.medicineAllergyIds)
  const sensitivities = getSelectedSensitivities(profile.sensitivityIds)
  const visibleSection = section === "medicine" && medicineAllergies.length > 0 ? "medicine" : "food"

  return (
    <main
      className={`page space-y-6 ${isLargeText ? "large-text-mode" : ""}`}
      dir={copy.direction}
      aria-labelledby="staff-heading"
    >
      <header className="flex items-center justify-between">
        <Button variant="ghost" className="-ms-3" onClick={onBack}>
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {copy.back}
        </Button>
        <div className="flex items-center gap-2">
          {theme && onThemeChange && <ThemeSelect value={theme} onChange={onThemeChange} language={language} />}
          <LanguageSelect value={language} onChange={onLanguageChange} />
        </div>
      </header>

      {isDemoFallback && <DemoFallbackNotice language={language} />}

      <ProfileBand
        name={profile.fullName}
        headingId="staff-heading"
        tone={visibleSection === "medicine" ? "medicine" : "primary"}
        label={<>
          {visibleSection === "medicine" ? <Pill aria-hidden="true" className="size-4" /> : <TriangleAlert aria-hidden="true" className="size-4" />}
          {visibleSection === "medicine" ? copy.medicalStaffEyebrow : copy.staffEyebrow}
        </>}
      >
        {birthText ? <p className="font-semibold">{birthText}</p> : undefined}
      </ProfileBand>

      <CommunicationTools
        key={`${profile.id}:${visibleSection}:${language}`}
        language={language}
        speechText={getProfileSpeechText(profile, language, visibleSection)}
        isLargeText={isLargeText}
        onLargeTextChange={setIsLargeText}
      >
        {visibleSection === "food" && <BookingSummaryButton profile={profile} language={language} />}
      </CommunicationTools>

      {profile.emergencyInfo && <EmergencySummary emergencyInfo={profile.emergencyInfo} language={language} />}

      <div className="staff-content">
        <div className="space-y-6">

          {visibleSection === "food" && (
            <StaffAllergyBoard foods={selectedFoods} customAllergies={getCustomFoodAllergies(profile, language)} language={language} />
          )}

          {visibleSection === "food" && dietaryConditions.length > 0 && (
            <StaffDietaryConditionBoard dietaryConditions={dietaryConditions} language={language} />
          )}

          {visibleSection === "medicine" && (
            <StaffMedicineAllergyBoard medicineAllergies={medicineAllergies} language={language} details={profile.medicineAllergyDetails} />
          )}

          {visibleSection === "food" && sensitivities.length > 0 && (
            <StaffSensitivityBoard sensitivities={sensitivities} language={language} />
          )}

          {visibleSection === "food" && (
            <StaffPreparationChecklist
              language={language}
              checkedItems={checkedItems}
              onCheckedItemsChange={setCheckedItems}
            />
          )}

          <p
            className={cn(
              "flex items-start gap-3 rounded-2xl border-2 border-primary bg-selected px-5 py-4 text-xl font-bold leading-snug text-primary",
              visibleSection === "medicine" && "border-medicine-ink bg-medicine-panel text-medicine-ink",
            )}
          >
            <MessageCircleWarning aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
            <span>{visibleSection === "medicine" ? copy.medicineAlternativeInstruction : copy.cannotAccommodate}</span>
          </p>

        </div>
        {profile.emergencyInfo && <EmergencyInfoSection emergencyInfo={profile.emergencyInfo} language={language} />}
      </div>

      <footer className="flex items-center justify-between border-t border-border pt-6 font-bold text-foreground">
        <span>{copy.thankYou}</span>
        <BalaWordmark className="[&>span]:text-xl" />
      </footer>
    </main>
  )
}
