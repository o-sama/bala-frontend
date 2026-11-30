import { ArrowUpRight, Pill, ShieldAlert } from "lucide-react"

import { useLargeText } from "@/app/viewer-preferences"
import type { ProfileSection } from "@/app/use-hash-route"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AppHeader } from "@/features/profile/app-header"
import { BookingSummaryButton } from "@/features/profile/booking-summary-button"
import { CommunicationTools } from "@/features/profile/communication-tools"
import { DemoFallbackNotice } from "@/features/profile/demo-fallback-notice"
import { EmergencyInfoSection } from "@/features/profile/emergency-info-section"
import { EmergencySummary } from "@/features/profile/emergency-summary"
import { ProfileBand } from "@/features/profile/profile-band"
import { getCustomFoodAllergies } from "@/features/profile/custom-food-allergies"
import { FoodProfileContent } from "@/features/profile/food-profile-content"
import { MedicineAllergySection } from "@/features/profile/medicine-allergy-section"
import { getSelectedMedicineAllergies, groupSelectedFoods, type PublicProfile } from "@/features/profile/profile-data"
import { getProfileSpeechText } from "@/features/profile/profile-speech-text"
import { translations, type SupportedLanguage } from "@/features/profile/translations"

interface PublicProfilePageProps {
  profile: PublicProfile
  language: SupportedLanguage
  onLanguageChange: (language: SupportedLanguage) => void
  activeSection: ProfileSection
  onActiveSectionChange: (section: ProfileSection) => void
  onShowToStaff: (section: ProfileSection) => void
  /** True when the link matched no profile and the demo is shown in its place. */
  isDemoFallback?: boolean
}

export function PublicProfilePage({
  profile,
  language,
  onLanguageChange,
  activeSection,
  onActiveSectionChange,
  onShowToStaff,
  isDemoFallback = false,
}: PublicProfilePageProps) {
  const [isLargeText, setIsLargeText] = useLargeText()
  const copy = translations[language]
  const medicineAllergies = getSelectedMedicineAllergies(profile.medicineAllergyIds)
  const hasMedicineTab = medicineAllergies.length > 0
  const visibleSection = hasMedicineTab ? activeSection : "food"
  const strictFoodAllergyCount =
    groupSelectedFoods(profile.selectedFoodIds).flatMap((group) => group.foods).length + getCustomFoodAllergies(profile, language).length
  const date = new Intl.DateTimeFormat(copy.locale, { dateStyle: "medium" }).format(
    new Date(`${profile.updatedAt}T12:00:00`),
  )

  return (
    <main
      className={`phone-panel space-y-6 ${isLargeText ? "large-text-mode" : ""}`}
      dir={copy.direction}
      aria-label={copy.allergyProfile}
    >
      <AppHeader language={language} onLanguageChange={onLanguageChange} homeHref={`#/p/${profile.id}`} />

      {isDemoFallback && <DemoFallbackNotice language={language} />}

      <ProfileBand name={profile.fullName} headingId="profile-name">
        <p className="font-semibold">{copy.foodAllergyCount(strictFoodAllergyCount)}</p>
        <p className="text-xs text-white/70">{copy.lastUpdated}: {date}</p>
      </ProfileBand>

      {profile.emergencyInfo && <EmergencySummary emergencyInfo={profile.emergencyInfo} language={language} />}

      <CommunicationTools
        key={`${profile.id}:${visibleSection}:${language}`}
        language={language}
        speechText={getProfileSpeechText(profile, language, visibleSection)}
        isLargeText={isLargeText}
        onLargeTextChange={setIsLargeText}
      >
        {visibleSection === "food" && <BookingSummaryButton profile={profile} language={language} />}
      </CommunicationTools>

      <div>
        {hasMedicineTab ? (
          <Tabs
            dir={copy.direction}
            value={visibleSection}
            onValueChange={(value) => {
              const section = value as ProfileSection
              onActiveSectionChange(section)
            }}
          >
            <TabsList aria-label={copy.allergyProfile}>
              <TabsTrigger
                value="food"
                className="border-primary/30 bg-primary/5 text-primary data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                <ShieldAlert className="size-5 shrink-0" />
                <span>{copy.foodAllergies}</span>
              </TabsTrigger>
              <TabsTrigger
                value="medicine"
                className="border-medicine-border bg-medicine-panel text-medicine-ink data-[state=active]:border-medicine-ink data-[state=active]:bg-medicine-ink data-[state=active]:text-white"
              >
                <Pill className="size-5 shrink-0" />
                <span>{copy.medicineAllergiesHeading}</span>
              </TabsTrigger>
            </TabsList>
            <TabsContent value="food">
              <FoodProfileContent profile={profile} language={language} />
            </TabsContent>
            <TabsContent value="medicine">
              <div className="profile-body">
                <MedicineAllergySection medicineAllergies={medicineAllergies} language={language} details={profile.medicineAllergyDetails} />
                {profile.emergencyInfo && <EmergencyInfoSection emergencyInfo={profile.emergencyInfo} language={language} />}
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <FoodProfileContent profile={profile} language={language} />
        )}
      </div>

      <div className="profile-staff-action sticky bottom-3 z-20 wide:ms-auto wide:w-fit">
        <Button size="lg" className="h-12 w-full justify-between gap-8 rounded-2xl shadow-lg shadow-primary/25 wide:px-6" onClick={() => onShowToStaff(visibleSection)}>
          {copy.showToStaff}
          <ArrowUpRight aria-hidden="true" className="size-5 rtl:-scale-x-100" />
        </Button>
      </div>
    </main>
  )
}
