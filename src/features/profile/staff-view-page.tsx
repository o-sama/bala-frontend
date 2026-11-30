import { useState } from "react"
import { ArrowLeft, MessageCircleWarning, Pill, TriangleAlert } from "lucide-react"

import { useLargeText } from "@/app/viewer-preferences"
import type { ProfileSection } from "@/app/use-hash-route"
import { Button } from "@/components/ui/button"
import { BookingSummaryButton } from "@/features/profile/booking-summary-button"
import { CommunicationTools } from "@/features/profile/communication-tools"
import { CustomFoodAllergySection } from "@/features/profile/custom-food-allergy-section"
import { DemoFallbackNotice } from "@/features/profile/demo-fallback-notice"
import { EmergencyInfoSection } from "@/features/profile/emergency-info-section"
import { EmergencySummary } from "@/features/profile/emergency-summary"
import { LanguageSelect } from "@/features/profile/language-select"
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

interface StaffViewPageProps {
  profile: PublicProfile
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
  section?: ProfileSection
  onBack: () => void
  /** True when the link matched no profile and the demo is shown in its place. */
  isDemoFallback?: boolean
}

export function StaffViewPage({ profile, language, onLanguageChange, section = "food", onBack, isDemoFallback = false }: StaffViewPageProps) {
  const [isLargeText, setIsLargeText] = useLargeText()
  const [checkedItems, setCheckedItems] = useState<string[]>([])
  const copy = translations[language]
  const groups = groupSelectedFoods(profile.selectedFoodIds)
  const selectedFoods = groups.flatMap((group) => group.foods)
  const dietaryConditions = getSelectedDietaryConditions(profile.dietaryConditionIds)
  const medicineAllergies = getSelectedMedicineAllergies(profile.medicineAllergyIds)
  const sensitivities = getSelectedSensitivities(profile.sensitivityIds)
  const visibleSection = section === "medicine" && medicineAllergies.length > 0 ? "medicine" : "food"

  return (
    <main
      className={`phone-panel bg-warm-white space-y-6 ${isLargeText ? "large-text-mode" : ""}`}
      dir={copy.direction}
      aria-labelledby="staff-heading"
    >
      <header className="flex items-center justify-between">
        <Button variant="ghost" className="-ms-3" onClick={onBack}>
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {copy.back}
        </Button>
        <LanguageSelect value={language} onChange={onLanguageChange} />
      </header>

      {isDemoFallback && <DemoFallbackNotice language={language} />}

      <section
        className={cn(
          "rounded-2xl bg-primary px-5 py-4 text-primary-foreground shadow-sm",
          visibleSection === "medicine" && "bg-medicine-ink",
        )}
      >
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] opacity-80">
          {visibleSection === "medicine" ? <Pill className="size-5" /> : <TriangleAlert className="size-5" />}
          {visibleSection === "medicine" ? copy.medicalStaffEyebrow : copy.staffEyebrow}
        </p>
        <h1 id="staff-heading" className="mt-2 text-xl font-bold">{profile.fullName}</h1>
      </section>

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

          {visibleSection === "food" && <StaffAllergyBoard foods={selectedFoods} language={language} />}

          {visibleSection === "food" && <CustomFoodAllergySection profile={profile} language={language} />}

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
        <span>Bala <span className="text-xs uppercase tracking-widest text-muted-foreground">app</span></span>
      </footer>
    </main>
  )
}
