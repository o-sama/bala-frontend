import { useEffect, useState } from "react"

import { AppNavigation } from "@/app/app-navigation"
import { PlacesPage } from "@/features/reviews/places-page"
import { ReviewsPage } from "@/features/reviews/reviews-page"
import { featureFlags } from "@/app/feature-flags"
import { OwnerProfilePage } from "@/features/profile/owner-profile-page"
import { demoProfile, getProfileById, type FoodId, type CustomFoodAllergy } from "@/features/profile/profile-data"
import { PublicProfilePage } from "@/features/profile/public-profile-page"
import { StaffViewPage } from "@/features/profile/staff-view-page"
import { translations } from "@/features/profile/translations"
import { useViewerLanguage } from "@/app/viewer-preferences"
import { useHashRoute } from "@/app/use-hash-route"

export function App() {
  const { route, profileId, profileSection, navigate } = useHashRoute(featureFlags.ownerSetup)
  const [language, setLanguage] = useViewerLanguage()
  const baseProfile = getProfileById(profileId) ?? demoProfile
  const [profileSelections, setProfileSelections] = useState<Record<string, FoodId[]>>({})
  const selectedFoodIds = profileSelections[baseProfile.id] ?? baseProfile.selectedFoodIds
  const [customSelections, setCustomSelections] = useState<Record<string, CustomFoodAllergy[]>>({})
  const customFoodAllergies = customSelections[baseProfile.id] ?? baseProfile.customFoodAllergies ?? []
  const profile = { ...baseProfile, selectedFoodIds, customFoodAllergies }

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = translations[language].direction
  }, [language])

  return (
    <div className={`min-h-svh bg-canvas px-3 py-5 sm:px-6 sm:py-8 ${route !== "staff" ? "app-with-navigation" : ""}`}>
      {route !== "staff" && <AppNavigation route={route} profileId={profileId} />}
      {route === "places" && <PlacesPage key={profileId} profileId={profileId} onSaved={() => navigate("reviews")} />}
      {route === "reviews" && <ReviewsPage key={profileId} profileId={profileId} />}
      {route === "profile" && (
        <PublicProfilePage
          profile={profile}
          language={language}
          onLanguageChange={setLanguage}
          activeSection={profileSection}
          onActiveSectionChange={(section) => navigate("profile", section)}
          onShowToStaff={(section) => navigate("staff", section)}
        />
      )}
      {route === "staff" && (
        <StaffViewPage
          profile={profile}
          language={language}
          onLanguageChange={setLanguage}
          section={profileSection}
          onBack={() => navigate("profile", profileSection)}
        />
      )}
      {featureFlags.ownerSetup && route === "owner" && (
        <OwnerProfilePage
          selectedFoodIds={selectedFoodIds}
          customFoodAllergies={customFoodAllergies}
          onCustomFoodAllergiesChange={(allergies) => setCustomSelections((current) => ({ ...current, [baseProfile.id]: allergies }))}
          onSelectedFoodIdsChange={(foodIds) => {
            setProfileSelections((current) => ({ ...current, [baseProfile.id]: foodIds }))
          }}
          onPreview={() => navigate("profile")}
        />
      )}
    </div>
  )
}
