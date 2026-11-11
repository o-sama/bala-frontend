import { useEffect, useRef, useState } from "react"
import { ImagePlus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MAX_PHOTOS, PHOTO_TYPES, validatePhotoFiles, type ReviewPhoto } from "./review-data"

export function PhotoPreview({ photo, index }: { photo: ReviewPhoto; index: number }) {
  const imageRef = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo.blob)
    const image = imageRef.current
    if (image) image.src = objectUrl
    return () => { image?.removeAttribute("src"); URL.revokeObjectURL(objectUrl) }
  }, [photo.blob])
  return <img ref={imageRef} alt={`Review photo ${index + 1}`} className="aspect-square w-full rounded-xl object-cover" loading="lazy" />
}

async function readPhoto(file: File): Promise<ReviewPhoto> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return { id: crypto.randomUUID(), blob: file }
  } catch {
    throw new Error("A photo could not be read. Choose a valid JPEG, PNG or WebP image.")
  } finally {
    URL.revokeObjectURL(url)
  }
}

interface ReviewPhotosProps {
  photos: ReviewPhoto[]
  onChange: (photos: ReviewPhoto[]) => void
  onBusyChange: (busy: boolean) => void
}

export function ReviewPhotos({ photos, onChange, onBusyChange }: ReviewPhotosProps) {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function addPhotos(files: File[]) {
    setError("")
    const validation = validatePhotoFiles(files, photos.length)
    if (validation) { setError(validation); return }
    setBusy(true)
    onBusyChange(true)
    try {
      const newPhotos = await Promise.all(files.map(readPhoto))
      onChange([...photos, ...newPhotos])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Photos could not be added. Please try again.")
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }
  return (
    <div className="space-y-3">
      <div><label htmlFor="review-photos" className="text-sm font-bold">Photos <span className="font-normal text-muted-foreground">(optional)</span></label><p id="photo-help" className="mt-1 text-xs text-muted-foreground">Up to 5 photos · JPEG, PNG or WebP · 5 MB each</p></div>
      <label className={`focus-within:ring-2 focus-within:ring-ring flex min-h-24 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-warm-white p-4 text-sm font-bold ${busy ? "opacity-50" : ""}`}>
        <ImagePlus className="size-5" aria-hidden="true" />{busy ? "Reading photos…" : "Add photos"}
        <input id="review-photos" className="sr-only" type="file" accept={PHOTO_TYPES.join(",")} multiple disabled={busy || photos.length >= MAX_PHOTOS} aria-describedby="photo-help" onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ""
          if (files.length) void addPhotos(files)
        }} />
      </label>
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {photos.map((photo, index) => (
          <div key={photo.id} className="relative">
            <PhotoPreview photo={photo} index={index} />
            <Button type="button" size="icon" variant="outline" disabled={busy} aria-label={`Remove photo ${index + 1}`} className="absolute end-1 top-1 size-7 rounded-full" onClick={() => onChange(photos.filter((item) => item.id !== photo.id))}><X className="size-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  )
}
