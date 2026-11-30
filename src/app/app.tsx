import { lazy, Suspense, useEffect } from "react"
import { DirectionProvider } from "@base-ui/react/direction-provider"

import { AppBar } from "@/app/app-bar"
import { AppNavigation } from "@/app/app-navigation"
import { useThemePreference } from "@/app/theme"
import { featureFlags } from "@/app/feature-flags"
import { demoProfile, getProfileById } from "@/features/profile/profile-data"
import { PublicProfilePage } from "@/features/profile/public-profile-page"
import { StaffViewPage } from "@/features/profile/staff-view-page"
import { translations } from "@/features/profile/translations"
import { useViewerLanguage } from "@/app/viewer-preferences"
import { useHashRoute } from "@/app/use-hash-route"
import { useOwnerDraft } from "@/app/use-owner-draft"

// Scanning a band only needs the profile; reviews, maps and owner setup load on demand.
const PlacesPage = lazy(() => import("@/features/reviews/places-page").then((module) => ({ default: module.PlacesPage })))
const ReviewsPage = lazy(() => import("@/features/reviews/reviews-page").then((module) => ({ default: module.ReviewsPage })))
const OwnerProfilePage = lazy(() => import("@/features/profile/owner-profile-page").then((module) => ({ default: module.OwnerProfilePage })))

export function App() {
  const { route, profileId, profileSection, navigate } = useHashRoute(featureFlags.ownerSetup)
  const [language, setLanguage] = useViewerLanguage()
  const [theme, setTheme] = useThemePreference()
  const matchedProfile = getProfileById(profileId)
  const isDemoFallback = !matchedProfile
  const baseProfile = matchedProfile ?? demoProfile
  const { profile, setSelectedFoodIds, setCustomFoodAllergies } = useOwnerDraft(baseProfile)

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = translations[language].direction
  }, [language])

  return (
    <DirectionProvider direction={translations[language].direction}>
    <div className={`min-h-svh bg-background ${route !== "staff" ? "app-with-navigation" : ""}`}>
      {route !== "staff" && (
        <AppBar route={route} profileId={profileId} language={language} onLanguageChange={setLanguage} theme={theme} onThemeChange={setTheme} />
      )}
      <Suspense fallback={null}>
      {route === "places" && <PlacesPage key={profileId} profileId={profileId} language={language} onSaved={() => navigate("reviews")} />}
      {route === "reviews" && <ReviewsPage key={profileId} profileId={profileId} language={language} />}
      {route === "profile" && (
        <PublicProfilePage
          profile={profile}
          language={language}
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
          theme={theme}
          onThemeChange={setTheme}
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
      </Suspense>
      {route !== "staff" && <AppNavigation route={route} profileId={profileId} language={language} placement="bottom" />}
    </div>
    </DirectionProvider>
  )
}
