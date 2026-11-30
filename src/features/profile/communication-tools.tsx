import { useEffect, useRef, useState, type ReactNode } from "react"
import { AudioLines, Square, Type } from "lucide-react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { interactionCopy } from "@/features/profile/interaction-copy"
import { getRecommendedVoices, getVoicesWhenReady, selectBestVoice, speechRates } from "@/features/profile/speech-synthesis"
import { translations, type SupportedLanguage } from "@/features/profile/translations"
import { cn } from "@/lib/utils"
import { Notice } from "@/components/bala/notice"

interface CommunicationToolsProps {
  children?: ReactNode
  language: SupportedLanguage
  speechText: string
  isLargeText: boolean
  onLargeTextChange: (enabled: boolean) => void
}

export function CommunicationTools({ language, speechText, isLargeText, onLargeTextChange, children }: CommunicationToolsProps) {
  const copy = translations[language]
  const controls = interactionCopy[language]
  const [speakingText, setSpeakingText] = useState<string | null>(null)
  const isSpeaking = speakingText === speechText
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceUri, setVoiceUri] = useState("")
  const [error, setError] = useState("")
  const speechRequestId = useRef(0)
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
  const matchingVoices = getRecommendedVoices(voices, copy.locale)
  const hasVoiceChoice = matchingVoices.length > 1
  const voiceItems: Record<string, string> = {
    automatic: controls.automaticVoice,
    ...Object.fromEntries(matchingVoices.map((voice) => [voice.voiceURI, `${voice.name} (${voice.lang})`])),
  }

  useEffect(() => {
    if (!canSpeak) return
    const synthesis = window.speechSynthesis
    const updateVoices = () => setVoices(synthesis.getVoices())
    updateVoices()
    synthesis.addEventListener("voiceschanged", updateVoices)
    return () => synthesis.removeEventListener("voiceschanged", updateVoices)
  }, [canSpeak])

  // Invalidate callbacks and stop old content before a profile, tab, or language changes.
  useEffect(() => {
    return () => {
      speechRequestId.current += 1
      window.speechSynthesis?.cancel()
    }
  }, [speechText])

  function stopSpeech() {
    speechRequestId.current += 1
    window.speechSynthesis.cancel()
    setSpeakingText(null)
  }

  async function startSpeech() {
    const requestId = ++speechRequestId.current
    setError("")
    setSpeakingText(speechText)
    try {
      window.speechSynthesis.cancel()
      const availableVoices = await getVoicesWhenReady(window.speechSynthesis)
      if (speechRequestId.current !== requestId) return
      const selectedVoice = availableVoices.find((voice) => voice.voiceURI === voiceUri && matchingVoices.some((match) => match.voiceURI === voice.voiceURI))
        ?? selectBestVoice(availableVoices, copy.locale)
      if (!selectedVoice) {
        setError(controls.noVoice)
        setSpeakingText(null)
        return
      }
      const utterance = new SpeechSynthesisUtterance(speechText)
      utterance.voice = selectedVoice
      utterance.lang = selectedVoice.lang
      utterance.rate = speechRates[language]
      utterance.onend = () => {
        if (speechRequestId.current === requestId) setSpeakingText(null)
      }
      utterance.onerror = () => {
        if (speechRequestId.current !== requestId) return
        setSpeakingText(null)
        setError(controls.speechError)
      }
      window.speechSynthesis.speak(utterance)
    } catch (error) {
      if (speechRequestId.current !== requestId) return
      console.warn("Bala speech playback failed.", error)
      setSpeakingText(null)
      setError(controls.speechError)
    }
  }

  return (
    <section className="space-y-2" aria-label={copy.communicationTools}>
      <div className="communication-toolbar">
        {/* The voice picker is joined to Read aloud so it reads as that button's setting, not a separate control. */}
        <div role="group" aria-label={copy.readAloud} className="inline-flex max-w-full">
          <Button
            variant="outline"
            className={cn("text-sm", hasVoiceChoice && "rounded-e-none")}
            onClick={() => {
              if (!canSpeak) return
              if (isSpeaking) stopSpeech()
              else void startSpeech()
            }}
            disabled={!canSpeak}
            aria-pressed={isSpeaking}
          >
            {isSpeaking ? <Square aria-hidden="true" className="size-4" /> : <AudioLines aria-hidden="true" className="size-4" />}
            {isSpeaking ? copy.stopReading : copy.readAloud}
          </Button>
          {hasVoiceChoice && (
            <Select items={voiceItems} value={voiceUri || "automatic"} onValueChange={(value) => {
              if (value === null) return
              stopSpeech()
              setVoiceUri(value === "automatic" ? "" : value)
              setError("")
            }}>
              <SelectTrigger aria-label={controls.voice} title={controls.voice} className="-ms-px h-11 min-w-0 max-w-48 rounded-xl rounded-s-none text-sm max-sm:px-2.5">
                <span className="min-w-0 truncate text-muted-foreground max-sm:sr-only"><SelectValue /></span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="automatic">{controls.automaticVoice}</SelectItem>
                {matchingVoices.map((voice) => <SelectItem key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang})</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        <Button variant="outline" className="text-sm" onClick={() => onLargeTextChange(!isLargeText)} aria-pressed={isLargeText}>
          <Type aria-hidden="true" className="size-4" />{copy.largeText}
        </Button>
        {children}
      </div>
      {!canSpeak && <Notice tone="danger" role="status">{controls.noVoice}</Notice>}
      {error && <Notice tone="danger" className="font-semibold">{error}</Notice>}
    </section>
  )
}
