import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { App } from "@/app/app"
// Self-hosted so profile scans make no third-party font requests; unicode-range loads only the scripts in use.
import "@fontsource-variable/ibm-plex-sans/wdth.css" // weight + width axes: condensed cuts for ticket type
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css"
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css"
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css"
import "@/styles/globals.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
