import { useEffect } from "react"

import { AppNavigation } from "@/app/app-navigation"
import { PlacesPage } from "@/features/reviews/places-page"
import { ReviewsPage } from "@/features/reviews/reviews-page"
import { featureFlags } from "@/app/feature-flags"
import { OwnerProfilePage } from "@/features/profile/owner-profile-page"
import { demoProfile, getProfileById } from "@/features/profile/profile-data"
import { PublicProfilePage } from "@/features/profile/public-profile-page"
import { StaffViewPage } from "@/features/profile/staff-view-page"
import { translations } from "@/features/profile/translations"
import { useViewerLanguage } from "@/app/viewer-preferences"
import { useHashRoute } from "@/app/use-hash-route"
import { useOwnerDraft } from "@/app/use-owner-draft"

export function App() {
  const { route, profileId, profileSection, navigate } = useHashRoute(featureFlags.ownerSetup)
  const [language, setLanguage] = useViewerLanguage()
  const matchedProfile = getProfileById(profileId)
  const isDemoFallback = !matchedProfile
  const baseProfile = matchedProfile ?? demoProfile
  const { profile, setSelectedFoodIds, setCustomFoodAllergies } = useOwnerDraft(baseProfile)

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = translations[language].direction
  }, [language])

  return (
    <div className={`min-h-svh bg-canvas px-3 py-5 sm:px-6 sm:py-8 ${route !== "staff" ? "app-with-navigation" : ""}`}>
      {route !== "staff" && <AppNavigation route={route} profileId={profileId} language={language} />}
      {route === "places" && <PlacesPage key={profileId} profileId={profileId} language={language} onLanguageChange={setLanguage} onSaved={() => navigate("reviews")} />}
      {route === "reviews" && <ReviewsPage key={profileId} profileId={profileId} language={language} onLanguageChange={setLanguage} />}
      {route === "profile" && (
        <PublicProfilePage
          profile={profile}
          language={language}
          onLanguageChange={setLanguage}
          activeSection={profileSection}
          onActiveSectionChange={(section) => navigate("profile", section)}
          onShowToStaff={(section) => navigate("staff", section)}
          isDemoFallback={isDemoFallback}
        />
      )}
      {route === "staff" && (
        <StaffViewPage
          profile={profile}
          language={language}
          onLanguageChange={setLanguage}
          section={profileSection}
          onBack={() => navigate("profile", profileSection)}
          isDemoFallback={isDemoFallback}
        />
      )}
      {featureFlags.ownerSetup && route === "owner" && (
        <OwnerProfilePage
          selectedFoodIds={profile.selectedFoodIds}
          customFoodAllergies={profile.customFoodAllergies ?? []}
          onCustomFoodAllergiesChange={setCustomFoodAllergies}
          onSelectedFoodIdsChange={setSelectedFoodIds}
          onPreview={() => navigate("profile")}
        />
      )}
    </div>
  )
}
